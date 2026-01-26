import { SimpleChatPage } from "./SimpleChatPage";
import { useTheme } from "@/hooks/useTheme";
import { Sparkles, Palette } from "lucide-react";
import { useState, useEffect } from "react";
import "@/styles/clay-macaron.css"; // 引入刚才创建的画笔

export function ClayChatPage() {
  const { theme, toggleTheme } = useTheme();
  const [chatStatus, setChatStatus] = useState<"idle" | "loading" | "speaking">("idle");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // 追踪鼠标位置，实现夏夏喜欢的 3D Card 效果
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (theme !== "clay") return;
      // 计算偏移比例 (-1 到 1)
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      setMousePos({ x, y });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [theme]);

  return (
    <div className={`macaron-theme ${theme === "clay" ? "clay-mode" : ""}`}>
      {theme === "clay" ? (
        <div className="relative min-h-screen overflow-hidden flex flex-col">
          {/* 🌿 夏夏的 3D 装饰层 */}
          <div className="fixed inset-0 pointer-events-none z-0">
            <div className="absolute top-10 left-10 w-64 h-64 bg-pink-200/40 rounded-full blur-[80px]" />
            <div className="absolute bottom-20 right-20 w-80 h-80 bg-blue-200/40 rounded-full blur-[100px]" />
          </div>

          {/* 🍬 主对话容器：带有 3D 倾斜效果 */}
          <div
            className="flex-1 flex items-center justify-center p-4 z-10 transition-transform duration-300 ease-out"
            style={{
              transform: `perspective(1000px) rotateX(${mousePos.y * -5}deg) rotateY(${mousePos.x * 5}deg)`,
            }}
          >
            <div className="clay-chat-card w-full max-w-lg overflow-hidden relative border-[6px] border-white shadow-2xl">
              {/* 卡片高光层 */}
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-white/10 to-white/40 z-20" />

              <SimpleChatPage onStatusChange={setChatStatus} />

              {/* 🐹 当正在加载时，显示萌萌的仓鼠 */}
              {chatStatus === "loading" && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none scale-50">
                  <HamsterLoader />
                </div>
              )}
            </div>
          </div>

          {/* 🔘 主题切换浮动球 */}
          <button
            onClick={toggleTheme}
            className="fixed bottom-6 right-6 p-4 rounded-full clay-chat-card jello-hover z-50 bg-white"
          >
            <Palette className="w-6 h-6 text-purple-400" />
          </button>

          {/* 🍭 底部提示 */}
          <div className="fixed bottom-6 left-6 flex items-center gap-2 text-text-soft opacity-60">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest">
              Xiaxia's Dreamy Edition
            </span>
          </div>

          {/* 🌈 注入 CSS 变量与夏夏收集的样式 */}
          <style>{`
            .clay-mode .chat-bubble-user {
              animation: jello-horizontal 0.6s both;
              background: var(--m-pink) !important;
              border: 3px solid #fff !important;
              box-shadow: 0px 8px 15px rgba(255, 182, 193, 0.4), inset 0px 4px 4px rgba(255,255,255,0.6) !important;
              color: #7a4d5d !important;
            }

            .clay-mode .chat-bubble-assistant {
              animation: jello-horizontal 0.6s both;
              background: var(--m-blue) !important;
              border: 3px solid #fff !important;
              box-shadow: 0px 8px 15px rgba(176, 224, 230, 0.4), inset 0px 4px 4px rgba(255,255,255,0.6) !important;
              color: #4d6a7a !important;
            }

            /* 输入框 Q 弹效果 */
            .clay-mode input {
              background: #fff !important;
              border-radius: 20px !important;
              border: 4px solid var(--m-purple) !important;
              box-shadow: inset 4px 4px 10px rgba(232, 216, 255, 0.5) !important;
              transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            }
            .clay-mode input:focus {
              transform: scale(1.02);
              border-color: #ffdae9 !important;
            }
          `}</style>
        </div>
      ) : (
        <SimpleChatPage onStatusChange={setChatStatus} />
      )}
    </div>
  );
}

// 🐹 内部组件：小仓鼠跑轮 (夏夏选的那个！)
function HamsterLoader() {
  return (
    <div className="wheel-and-hamster">
      <div className="wheel"></div>
      <div className="hamster">
        <div className="hamster__body">
          <div className="hamster__head">
            <div className="hamster__ear"></div>
            <div className="hamster__eye"></div>
            <div className="hamster__nose"></div>
          </div>
          <div className="hamster__limb--fr"></div>
          <div className="hamster__limb--fl"></div>
          <div className="hamster__limb--br"></div>
          <div className="hamster__limb--bl"></div>
          <div className="hamster__tail"></div>
        </div>
      </div>
      <div className="spoke"></div>
    </div>
  );
}

export default ClayChatPage;
