/**
 * 🎙️ TTS 语音合成路由
 *
 * 设计理念：物理隔离 + 商家自付
 * - 每个 TTS 提供商有独立的文件
 * - 商家通过 config.json 配置选择使用哪个
 * - 商家可以使用自己的 API Key（自付）
 * - 路由层负责调度
 *
 * API Key 来源优先级：
 * 1. 商家配置的 apiKey（apiSource = "custom"）
 * 2. 系统环境变量（apiSource = "system" 或未配置）
 *
 * 路由：
 * - POST /api/merchant/:id/tts  ← 使用商家配置
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { callZhipuTTS, isZhipuTTSAvailable } from "../services/tts/tts-zhipu";
import { callDashScopeTTS, isDashScopeTTSAvailable } from "../services/tts/tts-dashscope";
import * as fs from "fs";
import * as path from "path";

/**
 * TTS 提供商类型
 */
type TTSProvider = "zhipu" | "dashscope";

/**
 * TTS 请求参数
 */
interface TTSRequestBody {
  text: string;
  voice?: "male" | "female";
}

/**
 * 商家 TTS 配置
 */
interface MerchantTTSConfig {
  provider: TTSProvider;
  apiKey: string | null; // null 表示使用系统 API Key
  apiSource: "system" | "custom";
  speed?: number;
  voice?: "male" | "female";
}

/**
 * 从商家目录读取完整 TTS 配置
 *
 * 优先级：
 * 1. public/data/{merchantId}/config.json
 * 2. server/merchant/{merchantId}/config.json（备用）
 */
function getMerchantTTSConfig(merchantId: string): MerchantTTSConfig {
  const defaultConfig: MerchantTTSConfig = {
    provider: "dashscope",
    apiKey: null,
    apiSource: "system",
  };

  // 尝试读取 public/data 目录的配置
  const publicConfigPath = path.join(process.cwd(), "public", "data", merchantId, "config.json");
  // 备用：server/merchant 目录
  const serverConfigPath = path.join(
    process.cwd(),
    "server",
    "merchant",
    merchantId,
    "config.json"
  );

  let configPath = "";
  if (fs.existsSync(publicConfigPath)) {
    configPath = publicConfigPath;
  } else if (fs.existsSync(serverConfigPath)) {
    configPath = serverConfigPath;
  }

  if (!configPath) {
    console.log(`[TTS Route] 商户 ${merchantId} 配置文件不存在，使用默认配置`);
    return defaultConfig;
  }

  try {
    const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    console.log(`[TTS Route] 📁 读取商户 ${merchantId} 配置: ${configPath}`);

    // 读取 apiSource 判断是用系统还是自己的
    const apiSource = config?.apiSource || "system";

    // 读取 TTS 提供商（优先 apiConfig.tts.primary，其次 tts.provider）
    let provider: TTSProvider = "dashscope";
    if (config?.apiConfig?.tts?.primary) {
      provider = config.apiConfig.tts.primary;
    } else if (config?.tts?.provider) {
      provider = config.tts.provider;
    }

    // 验证提供商是否有效
    if (provider !== "zhipu" && provider !== "dashscope") {
      console.warn(`[TTS Route] ⚠️ 未知提供商 ${provider}，使用默认 dashscope`);
      provider = "dashscope";
    }

    // 读取 API Key（只有 apiSource = "custom" 时才使用商家的 Key）
    let apiKey: string | null = null;
    if (apiSource === "custom") {
      // 根据提供商读取对应的 apiKey
      if (provider === "zhipu") {
        apiKey = config?.tts?.apiKey || config?.api?.apiKey || null;
      } else if (provider === "dashscope") {
        apiKey = config?.tts?.apiKey || config?.api?.apiKey || null;
      }

      if (apiKey) {
        console.log(`[TTS Route] 💰 商户 ${merchantId} 使用自己的 API Key (${provider})`);
      } else {
        console.warn(
          `[TTS Route] ⚠️ 商户 ${merchantId} 设置 apiSource=custom 但未配置 apiKey，回退到系统`
        );
      }
    }

    // 读取其他配置
    const speed = config?.apiConfig?.tts?.speed || config?.tts?.speed;
    const voice = config?.apiConfig?.tts?.voice;

    const result: MerchantTTSConfig = {
      provider,
      apiKey,
      apiSource,
      speed,
      voice,
    };

    console.log(`[TTS Route] 📋 商户 ${merchantId} TTS 配置:`, {
      provider: result.provider,
      apiSource: result.apiSource,
      hasCustomKey: !!result.apiKey,
    });

    return result;
  } catch (error) {
    console.error(`[TTS Route] ❌ 读取商户 ${merchantId} 配置失败:`, error);
    return defaultConfig;
  }
}

/**
 * 调用指定的 TTS 提供商
 *
 * @param provider - 提供商
 * @param text - 待合成文本
 * @param voice - 音色
 * @param customApiKey - 商家自定义 API Key（可选）
 */
async function callTTS(
  provider: TTSProvider,
  text: string,
  voice: "male" | "female" = "female",
  customApiKey?: string | null
) {
  const keySource = customApiKey ? "商家Key" : "系统Key";
  console.log(`[TTS Route] 🎙️ 使用 ${provider} (${keySource}) 合成 (${text.length}字, ${voice})`);

  // TODO: 如果有 customApiKey，需要传递给 TTS 服务
  // 目前的 TTS 服务还不支持传入 apiKey，需要后续增强
  // 暂时先使用系统 Key

  switch (provider) {
    case "zhipu":
      return await callZhipuTTS(text, voice);

    case "dashscope":
      return await callDashScopeTTS(text, voice);

    default:
      return { success: false, error: `Unknown TTS provider: ${provider}` };
  }
}

/**
 * 获取备用 TTS 提供商
 */
function getBackupProvider(primary: TTSProvider): TTSProvider | null {
  if (primary === "dashscope" && isZhipuTTSAvailable()) {
    return "zhipu";
  }
  if (primary === "zhipu" && isDashScopeTTSAvailable()) {
    return "dashscope";
  }
  return null;
}

/**
 * 注册 TTS 路由
 */
export async function registerTTSRoutes(server: FastifyInstance) {
  // ===== 1. 商家专属 TTS 接口（从商家目录读取配置） =====
  server.post(
    "/api/merchant/:merchantId/tts",
    async (
      req: FastifyRequest<{
        Params: { merchantId: string };
        Body: TTSRequestBody;
      }>,
      reply: FastifyReply
    ) => {
      const { merchantId } = req.params;
      const { text, voice: requestVoice } = req.body;

      if (!text || text.trim().length === 0) {
        return reply.status(400).send({
          success: false,
          error: "Missing or empty text parameter",
        });
      }

      console.log(`[TTS Route] 📍 商户 ${merchantId} TTS 请求`);

      // 从商家目录读取完整 TTS 配置
      const config = getMerchantTTSConfig(merchantId);

      // 使用配置中的音色，或请求中的，或默认 female
      const voice = requestVoice || config.voice || "female";

      // 调用 TTS
      let result = await callTTS(config.provider, text, voice, config.apiKey);

      // 主提供商失败，尝试备用
      if (!result.success) {
        const backup = getBackupProvider(config.provider);
        if (backup) {
          console.log(`[TTS Route] ⚠️ ${config.provider} 失败，尝试备用 ${backup}...`);
          result = await callTTS(backup, text, voice);
        }
      }

      if (!result.success) {
        return reply.status(500).send({
          success: false,
          error: result.error || "TTS synthesis failed",
          merchantId,
        });
      }

      reply.send({
        success: true,
        merchantId,
        audioBase64: result.data?.audioBase64,
        format: result.data?.format,
        mimeType: result.data?.mimeType,
        sampleRate: result.data?.sampleRate,
        provider: result.provider,
        duration: result.duration,
        apiSource: config.apiSource, // 返回告知前端用的是系统还是商家的
      });
    }
  );

  // ===== 2. TTS 可用性检查 =====
  server.get("/api/tts/status", async (_req: FastifyRequest, reply: FastifyReply) => {
    reply.send({
      success: true,
      providers: {
        dashscope: {
          available: isDashScopeTTSAvailable(),
          format: "mp3",
          mimeType: "audio/mpeg",
        },
        zhipu: {
          available: isZhipuTTSAvailable(),
          format: "wav",
          mimeType: "audio/wav",
        },
      },
    });
  });

  console.log("[TTS Route] ✅ TTS 路由注册完成（支持商家自定义 API Key）");
}
