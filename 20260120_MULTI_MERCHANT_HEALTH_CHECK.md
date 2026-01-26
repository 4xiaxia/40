# 🔍 多商家隔离健康检查功能上线

**日期**: 2026-01-20  
**功能**: 一键验证多商家资源隔离机制  
**状态**: ✅ 已完成

---

## 📋 背景

用户明确要求所有 Agent 和配置系统必须"一个萝卜一个坑"，每个商家独享资源，防止数据串商家或配置覆盖。为了验证改造后的架构是否真正做到多商家隔离，新增了**多商家隔离健康检查功能**。

---

## 🎯 检查项

### 1. ConfigManager 配置隔离
- **验证内容**: 不同商家的配置互不干扰
- **检测方式**: 并发加载 `dongli` 和 `test_merchant_2` 两个商家的配置
- **判定标准**: 各自的 `merchantId` 字段匹配，且配置对象不同

### 2. Agent C 知识库隔离
- **验证内容**: 每个商家有独立的知识库缓存
- **检测方式**: 初始化两个商家的知识库，调用 `getStatus(merchantId)` 获取状态
- **判定标准**: 各自返回正确的 `merchantId` 和独立的 `itemCount`

### 3. Agent D 统计隔离
- **验证内容**: 报缺/对话统计按商家分桶
- **检测方式**: 调用 `getStats(merchantId)` 获取两个商家的统计数据
- **判定标准**: `merchantId` 正确且 `daily` 对象独立

### 4. Context Pool 隔离
- **验证内容**: Redis Key 按 `merchantId` 隔离
- **检测方式**: 
  - 写入测试 Key: `ctx:dongli:user123:session456` 和 `ctx:test_merchant_2:user789:session012`
  - 验证能够独立读写，互不干扰
  - 自动清理测试数据
- **判定标准**: 两个 Key 能够成功写入和读取

### 5. 监控接口权限校验
- **验证内容**: 不带 `merchantId` 的请求会被正确拒绝
- **检测方式**: 模拟空 `merchantId` 请求，验证是否返回 400 错误
- **判定标准**: 接口要求显式传入 `merchantId`，不允许默认值

---

## 🛠️ 实现细节

### 后端接口

**文件**: `server/routes/health-check.ts`

```typescript
export async function registerHealthCheckRoutes(server: FastifyInstance) {
  server.get("/api/monitor/health-check", async (req, reply) => {
    // 执行 5 项隔离检查
    // 返回检查结果和汇总统计
  });
}
```

**注册位置**: `server/server.ts`

```typescript
import { registerHealthCheckRoutes } from "./routes/health-check";

// 在服务启动时注册路由
await registerHealthCheckRoutes(server);
```

### 前端 UI

**文件**: `src/views/admin/MonitorPage.tsx`

**位置**: 监控面板 → 系统状态卡片下方

**功能组件**:
1. **一键自检按钮**: 点击触发后端健康检查接口
2. **汇总统计**: 显示总检查项、通过数、异常数
3. **详细结果列表**: 逐项展示检查状态（✅ 通过 / ⚠️ 警告 / ❌ 失败）

**响应示例**:

```json
{
  "success": true,
  "checks": [
    {
      "name": "ConfigManager 配置隔离",
      "status": "pass",
      "message": "多商家配置独立存储 (dongli, test_merchant_2)"
    },
    {
      "name": "Agent C 知识库隔离",
      "status": "pass",
      "message": "多商家知识库独立缓存 (dongli: 150条, test_merchant_2: 0条)"
    }
    // ... 其他检查项
  ],
  "summary": {
    "total": 5,
    "passed": 5,
    "failed": 0,
    "warnings": 0
  }
}
```

---

## ✅ 验证结果说明

### 通过标准（全绿灯）
- 所有 5 项检查均为 `pass` 状态
- 说明多商家资源隔离机制正常工作

### 警告（黄色）
- 检测到潜在风险但不影响核心功能
- 例如: Redis 未连接（降级为内存模式）

### 失败（红色）
- 关键隔离机制失效
- 需要立即修复，否则可能导致商家数据串号

---

## 🚀 使用方法

### 操作步骤
1. 打开后台管理 → **监控面板**
2. 找到"👍 多商家隔离健康检查"卡片
3. 点击右上角"🔍 一键自检"按钮
4. 等待 2-3 秒，查看检查结果

### 最佳实践
- **定期检查**: 建议每次部署后、修改核心 Agent 代码后执行一次
- **多商家场景**: 如果系统服务多个商家，每次新增商家配置后运行自检
- **调试工具**: 出现商家数据异常时，优先运行健康检查定位问题

---

## 📌 关键文件清单

| 文件路径 | 作用 |
|---------|------|
| `server/routes/health-check.ts` | 健康检查后端 API 实现 |
| `server/server.ts` | 注册健康检查路由 |
| `src/views/admin/MonitorPage.tsx` | 前端健康检查 UI 组件 |
| `server/config-manager.ts` | ConfigManager 多商家隔离实现 |
| `server/agents/agent-c.ts` | Agent C 知识库按商家隔离实现 |
| `server/agents/agent-d.ts` | Agent D 统计按商家隔离实现 |
| `server/context-pool.ts` | Context Pool Redis Key 按商家隔离 |
| `server/routes/monitor.ts` | 监控接口 merchantId 权限校验 |

---

## 🎯 架构保证

本次上线的健康检查功能，验证了以下架构原则的落地：

✅ **ConfigManager**: 多商家配置 Map + ensureConfig  
✅ **Agent C**: knowledgeByMerchant 独立缓存  
✅ **Agent D**: dailyStatsByMerchant + missingQuestionsByMerchant 分桶  
✅ **Context Pool**: Redis Key 格式 `ctx:{merchantId}:{userId}:{sessionId}`  
✅ **监控接口**: 强制传入 merchantId，拒绝默认值  

---

## 📝 后续优化建议

1. **自动化测试集成**: 将健康检查纳入 CI/CD 流程
2. **告警机制**: 检查失败时自动发送钉钉/邮件通知
3. **历史记录**: 记录每次健康检查的结果，追踪系统稳定性趋势
4. **商家压测**: 模拟 100+ 并发商家请求，验证极端场景下的隔离能力

---

## ✨ 总结

这套健康检查机制为"一个萝卜一个坑"的多商家架构提供了**可验证性**。每次代码变更后，只需一键自检，即可确认商家隔离机制未被破坏。这不仅提升了系统可靠性，也增强了团队对架构改造成果的信心。

**架构原则**: 眼见为实，自检为王 🔍
