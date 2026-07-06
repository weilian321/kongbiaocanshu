# 知识库API对接配置手册

## 概述

投标参数智能分析智能体支持对接企业统一知识库，用于合规校验、案例匹配、资质文件查询等场景。本文档说明如何配置知识库API接口，实现智能体与知识库的安全数据互通。

## 接口规范

### 鉴权方式

支持以下两种鉴权方式：

1. **Bearer Token**
```http
Authorization: Bearer <your-api-key>
```

2. **API Key Header**
```http
X-API-Key: <your-api-key>
```

### 请求格式

```http
POST /search
Content-Type: application/json

{
  "query": "检索关键词",
  "type": "compliance|case|qualification|technical|general",
  "params": {
    "category": "可选分类过滤",
    "limit": 10
  }
}
```

### 响应格式

```json
{
  "entries": [
    {
      "id": "entry-uuid",
      "title": "词条标题",
      "score": 0.85,
      "content": "词条内容摘要",
      "source": "来源分类",
      "url": "详细页面URL（可选）"
    }
  ],
  "total": 42,
  "page": 1
}
```

## 配置方式

### 1. 配置文件方式

编辑 `agent/config/agent.json` 中的 `knowledgeBase` 配置：

```json
{
  "knowledgeBase": {
    "apiEndpoint": "https://kb.yourcompany.com/api/v1",
    "apiKey": "your-api-key-here",
    "timeout": 30000,
    "retryCount": 3,
    "retryDelay": 1000,
    "maxRequestRate": 10
  }
}
```

| 参数 | 说明 | 默认值 |
|------|------|--------|
| apiEndpoint | 知识库API地址 | - |
| apiKey | API访问密钥 | - |
| timeout | 请求超时时间(ms) | 30000 |
| retryCount | 失败重试次数 | 3 |
| retryDelay | 重试间隔(ms) | 1000 |
| maxRequestRate | 每秒最大请求数 | 10 |

### 2. 环境变量方式

```bash
export KB_API_ENDPOINT="https://kb.yourcompany.com/api/v1"
export KB_API_KEY="your-api-key-here"
export KB_TIMEOUT=30000
export KB_RETRY_COUNT=3
```

### 3. 运行时动态配置

```typescript
import { BidAnalysisAgent } from './agent/index.js';

const agent = new BidAnalysisAgent();

// 在分析时动态传入知识库配置
await agent.startAnalysis('项目名称', {
  rawText: '招标文件内容...',
}, {
  knowledgeBase: {
    apiEndpoint: 'https://kb.yourcompany.com/api/v1',
    apiKey: 'your-api-key',
    timeout: 30000,
    retryCount: 3,
    retryDelay: 1000,
    maxRequestRate: 10
  }
});
```

## 知识库内容要求

智能体使用知识库进行以下类型的内容检索：

| 检索类型 | 说明 | 建议内容 |
|----------|------|---------|
| compliance | 合规校验 | 法规要求、资质标准、合规文档 |
| case | 案例匹配 | 历史投标项目、技术方案模板 |
| qualification | 资质查询 | 企业资质证书、认证文件 |
| technical | 技术参考 | 产品白皮书、技术方案文档 |
| general | 通用检索 | 综合知识库内容 |

## 接口调用流程

```
用户上传招标文件
    ↓
智能体提取招标参数和资质要求
    ↓
并发调用知识库API（合规/案例/资质/技术）
    ↓
获取匹配词条和合规依据
    ↓
联动分析：校验投标响应合规性
    ↓
结果输出到分析报告和偏离表
```

## 安全配置

### 传输加密
- 必须使用HTTPS协议
- 支持TLS 1.2+

### 访问控制
- 建议配置IP白名单
- 建议使用专用服务账号

### 数据脱敏
- 知识库API调用全程加密
- 无核心业务数据明文传输
- 支持接口调用日志审计

## 异常处理

智能体内置多级容错机制：

1. **超时处理**：单次请求30秒超时自动中断
2. **重试机制**：默认3次重试，指数退避
3. **降级策略**：知识库不可用时继续执行其他分析，并提示用户
4. **日志记录**：所有接口调用记录可追溯

## 验证配置

```bash
# 测试知识库API连通性
curl -X POST https://kb.yourcompany.com/api/v1/search \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer your-api-key" \
  -d '{"query":"ISO9001","type":"qualification"}'
```

成功响应示例：
```json
{
  "entries": [
    {
      "id": "cert-001",
      "title": "ISO9001质量管理体系认证证书",
      "score": 0.95,
      "content": "证书编号：XXX，有效期至2026年12月",
      "source": "公司资质库"
    }
  ],
  "total": 1
}
```

## 常见问题

**Q: 知识库API未配置时影响使用吗？**
A: 不影响核心功能。未配置时知识库联动功能自动跳过，仅使用产品参数库进行分析。

**Q: 支持对接多个知识库吗？**
A: 当前版本支持配置一个主知识库。如需对接多个，可通过API网关统一路由。

**Q: 知识库内容更新后需要重启智能体吗？**
A: 不需要。知识库内容由API实时检索，始终获取最新数据。
