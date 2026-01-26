/**
 * 服务端配置管理器
 */

interface ApiConfig {
  asr?: {
    primary: string;
    backup?: string[];
  };
  tts?: {
    primary: string;
    backup?: string[];
  };
  llm?: {
    primary: string;
    model: string;
    backup?: {
      provider: string;
      model: string;
    };
  };
}

interface MerchantConfig {
  merchantId: string;
  name: string;
  avatar?: string;
  apiSource?: "system" | "custom";
  prompts: {
    system: string;
    welcome: string;
    chitchat?: string;
    fallback?: {
      timeout?: string;
      error?: string;
      notFound?: string;
      offline?: string;
    };
  };
  apiConfig?: ApiConfig;
  dataSource: {
    knowledge: "local" | "mongodb";
    hotQuestions: "local" | "mongodb";
    config: "local" | "mongodb";
  };
  api?: {
    apiKey: string;
    endpoint?: string;
    provider?: string;
    model?: string;
  };
  // 兼容前端可能传入的额外 ASR/TTS 字段
  asr?: Record<string, unknown>;
  tts?: Record<string, unknown>;
  cache: {
    enabled: boolean;
    ttl: number;
    provider?: "dragonfly" | "memory";
  };
}

class ConfigManager {
  private configs: Map<string, MerchantConfig> = new Map();
  private merchantId = "dongli";

  /**
   * 初始化配置管理器
   */
  async init(): Promise<void> {
    console.log("[ConfigManager] 初始化配置管理器...");
    // 预加载默认商户配置
    try {
      await this.loadConfig("dongli");
      console.log("[ConfigManager] ✅ 默认配置加载完成");
    } catch {
      console.warn("[ConfigManager] ⚠️ 默认配置加载失败，将在首次使用时加载");
    }
  }

  getMerchantId(): string {
    return this.merchantId;
  }

  getConfig(merchantId?: string): MerchantConfig | null {
    const id = merchantId || this.merchantId;
    return this.configs.get(id) || null;
  }

  /**
   * 确保指定商家的配置已加载
   */
  async ensureConfig(merchantId: string = "dongli"): Promise<MerchantConfig> {
    const existing = this.configs.get(merchantId);
    if (existing) return existing;

    await this.loadConfig(merchantId);
    const loaded = this.configs.get(merchantId);
    if (!loaded) {
      throw new Error(`[ConfigManager] 无法加载商家配置: ${merchantId}`);
    }
    return loaded;
  }

  async loadConfig(merchantId: string = "dongli"): Promise<MerchantConfig> {
    this.merchantId = merchantId;

    // 从文件读取配置
    const { getPublicConfigPath, getServerConfigPath } = await import("./config/paths");
    const fs = await import("fs/promises");

    // 优先读取server/merchant目录，其次读取public/data目录
    const serverPath = getServerConfigPath(merchantId);
    const publicPath = getPublicConfigPath(merchantId);

    let rawConfig: Record<string, unknown> | null = null;

    try {
      // 1. 尝试读取server/merchant/config.json
      const data = await fs.readFile(serverPath, "utf-8");
      rawConfig = JSON.parse(data);
      console.log(`[ConfigManager] 从服务端配置读取: ${serverPath}`);
    } catch {
      // 2. 降级到public/data/config.json
      try {
        const data = await fs.readFile(publicPath, "utf-8");
        rawConfig = JSON.parse(data);
        console.log(`[ConfigManager] 从公共目录读取: ${publicPath}`);
      } catch {
        console.warn(`[ConfigManager] 配置文件不存在，使用默认配置`);
      }
    }

    // 合并默认配置
    const config: MerchantConfig = {
      merchantId,
      name: String(rawConfig?.name || "智能导游"),
      avatar: String(rawConfig?.avatar || "🤖"),
      apiSource: (rawConfig?.apiSource as "system" | "custom") || "system",
      prompts: {
        system: String(
          (rawConfig?.prompts as Record<string, unknown>)?.system ||
            "你是一個智能助手，請友好、專業地回答問題。"
        ),
        welcome: String(
          (rawConfig?.prompts as Record<string, unknown>)?.welcome ||
            "您好！我是智能小助手，有什麼可以幫您的？"
        ),
        chitchat: String(
          (rawConfig?.prompts as Record<string, unknown>)?.chitchat ||
            "我是助手，專門回答相關問題哦~"
        ),
        fallback: {
          timeout: "抱歉讓您久等了，我需要稍微整理一下思路。",
          error: "系統有點小狀況，正在調整中。如需緊急幫助，請聯繫工作人員。",
          notFound: "這個問題有點超出我的知識範圍了，建議您諮詢工作人員。",
          offline: "我有點不舒服，正在休息調整。您的問題我已經記下來啦！",
        },
      },
      apiConfig: (rawConfig?.apiConfig as ApiConfig) || {
        asr: { primary: "zhipu" },
        tts: { primary: "zhipu" },
        llm: { primary: "zhipu", model: "glm-4-flash" },
      },
      asr: rawConfig?.asr as Record<string, unknown>,
      tts: rawConfig?.tts as Record<string, unknown>,
      dataSource: {
        knowledge:
          (rawConfig?.dataSource as Record<string, unknown>)?.knowledge === "mongodb"
            ? "mongodb"
            : "local",
        hotQuestions:
          (rawConfig?.dataSource as Record<string, unknown>)?.hotQuestions === "mongodb"
            ? "mongodb"
            : "local",
        config: "local",
      },
      api: {
        apiKey: String((rawConfig?.api as Record<string, unknown>)?.apiKey || ""),
        provider: String((rawConfig?.api as Record<string, unknown>)?.provider || "zhipu"),
        model: String((rawConfig?.api as Record<string, unknown>)?.model || "glm-4-flash"),
      },
      cache: {
        enabled: true,
        ttl: 300,
        provider: "dragonfly",
      },
    };

    // 存入多商家配置表
    this.configs.set(merchantId, config);

    console.log(
      `[ConfigManager] ✅ 配置加载完成(${merchantId})，System Prompt: "${config.prompts.system.slice(
        0,
        50
      )}..."`
    );

    return config;
  }

  /**
   * 重新加载配置
   */
  async reloadConfig(merchantId?: string): Promise<void> {
    await this.loadConfig(merchantId || this.merchantId);
  }
}

export const configManager = new ConfigManager();
