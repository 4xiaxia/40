import { useState, useEffect } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Settings, BookOpen, Activity, Zap, Store, MessageSquare, Mic, Globe } from "lucide-react";
import { configManager } from "@/core/config-manager";

export default function DashboardPage() {
  const { merchantId } = useOutletContext<{ merchantId: string }>();
  const basePath = `/merchant/${merchantId}`;
  const [siteName, setSiteName] = useState("智能导游系统");
  const [stats, setStats] = useState({
    total: 0,
    voice: 0,
    text: 0,
    cacheHitRate: 0,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        // 1. 加载配置
        const config = await configManager.loadConfig();
        setSiteName(config.theme?.title || config.name || "智能导游系统");

        // 2. 加载统计数据（隔离模式）
        const res = await fetch(`/api/monitor/stats?merchantId=${merchantId}`);
        const data = await res.json();
        if (data.success) {
          setStats({
            total: data.data.dailyStats.totalDialogs,
            voice: data.data.dailyStats.voiceDialogs,
            text: data.data.dailyStats.textDialogs,
            cacheHitRate: data.data.dailyStats.cacheHitRate || 0,
          });
        }
      } catch (error) {
        console.error("加载首页数据失败:", error);
      }
    };
    loadData();
  }, [merchantId]);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">管理后台</h1>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 rounded-full">
            <Store size={14} className="text-blue-500" />
            <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
              {merchantId}
            </span>
          </div>
        </div>
        <p className="text-slate-500 dark:text-slate-400 mt-2">智能导游系统 4.0 - {siteName}</p>
      </div>

      {/* 实时统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          label="今日对话总数" 
          value={stats.total.toString()} 
          icon={<MessageSquare className="w-5 h-5" />}
          color="text-blue-600"
          bg="bg-blue-50"
        />
        <StatCard 
          label="语音交互" 
          value={stats.voice.toString()} 
          icon={<Mic className="w-5 h-5" />}
          color="text-purple-600"
          bg="bg-purple-50"
        />
        <StatCard 
          label="文本交互" 
          value={stats.text.toString()} 
          icon={<Globe className="w-5 h-5" />}
          color="text-emerald-600"
          bg="bg-emerald-50"
        />
        <StatCard 
          label="缓存命中率" 
          value={`${stats.cacheHitRate}%`} 
          icon={<Zap className="w-5 h-5" />}
          color="text-orange-600"
          bg="bg-orange-50"
        />
      </div>

      {/* 快捷入口 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to={`${basePath}/config`}
          className="block p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Settings className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">配置生成器</h3>
              <p className="text-sm text-slate-500">API、Prompt、主题</p>
            </div>
          </div>
        </Link>

        <Link
          to={`${basePath}/knowledge`}
          className="block p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-green-500 dark:hover:border-green-500 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <BookOpen className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">知识库</h3>
              <p className="text-sm text-slate-500">编辑、导入导出</p>
            </div>
          </div>
        </Link>

        <Link
          to={`${basePath}/hot-questions`}
          className="block p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-orange-500 dark:hover:border-orange-500 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <Zap className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">热门问题</h3>
              <p className="text-sm text-slate-500">缓存答案管理</p>
            </div>
          </div>
        </Link>

        <Link
          to={`${basePath}/monitor`}
          className="block p-6 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-500 dark:hover:border-purple-500 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Activity className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">监控面板</h3>
              <p className="text-sm text-slate-500">日志、统计、报缺</p>
            </div>
          </div>
        </Link>
      </div>

      {/* 系统状态 */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">系统健康度</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard 
            label="Agent A" 
            value="在线" 
            icon={<Activity className="w-4 h-4" />}
            color="text-green-600" 
            bg="bg-slate-50"
          />
          <StatCard 
            label="Agent B" 
            value="在线" 
            icon={<Activity className="w-4 h-4" />}
            color="text-green-600" 
            bg="bg-slate-50"
          />
          <StatCard 
            label="Agent C" 
            value="在线" 
            icon={<Activity className="w-4 h-4" />}
            color="text-green-600" 
            bg="bg-slate-50"
          />
          <StatCard 
            label="Agent D" 
            value="在线" 
            icon={<Activity className="w-4 h-4" />}
            color="text-green-600" 
            bg="bg-slate-50"
          />
        </div>
      </div>

      {/* 快速开始 */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">快速开始</h2>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 text-sm font-semibold">
              1
            </div>
            <div>
              <p className="text-slate-700 dark:text-slate-300">
                在<strong>配置生成器</strong>中设置AI模型、Prompt和主题
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 text-sm font-semibold">
              2
            </div>
            <div>
              <p className="text-slate-700 dark:text-slate-300">
                在<strong>知识库</strong>中录入常见问答（价格、信息等）
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 text-sm font-semibold">
              3
            </div>
            <div>
              <p className="text-slate-700 dark:text-slate-300">
                访问前台页面测试：
                <a
                  href={`/chat?merchant=${merchantId}&userId=test&mode=text`}
                  className="ml-2 text-blue-600 hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  /chat?merchant={merchantId}
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ 
  label, 
  value, 
  icon, 
  color, 
  bg 
}: { 
  label: string; 
  value: string; 
  icon: React.ReactNode; 
  color: string; 
  bg: string;
}) {
  return (
    <div className={`p-6 ${bg} rounded-xl border border-transparent hover:border-slate-200 transition-all`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <div className={color}>{icon}</div>
      </div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </div>
  );
}
