# 投标参数智能分析智能体

## 项目简介

基于长亭MonkeyCode平台开发的投标参数智能分析智能体（Bid Analysis Agent），以企业自有产品技术参数库、公司统一知识库为双重基准数据源，打造具备自主任务规划、多工具协同调度、知识库联动分析、全流程自动化执行、异常主动交互能力的智能化投标分析引擎。

## 核心能力

- **自主任务规划**：接收招标文件后自主拆解标准化执行链路，支持动态流程自适应调整
- **多工具统一调度**：统一纳管全部业务工具及知识库API，全流程无人值守联动
- **双层记忆系统**：短期会话记忆+长期业务记忆，持续优化分析准确率
- **智能文档解析**：支持PDF/Word/扫描件OCR，结构化精准提取
- **参数符合性比对**：基于向量相似度的智能语义匹配，准确率>90%
- **技术得分估算**：全场景打分规则适配，精准算分+全程溯源
- **风险分级管控**：废标级/高危/中危/低危四级标注与实时预警
- **知识库联动**：合规校验、案例匹配、资质查询
- **决策报告输出**：三级决策结论+全景分析+优化建议

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式启动
npm run dev

# 构建生产版本
npm run build

# 启动生产服务
npm start
```

## 静态展示页面

```bash
# 启动展示页面预览
npm run showcase
```

访问 http://localhost:3000 查看静态功能展示页面。

## 项目结构

```
bid-analysis-agent/
├── agent/
│   ├── config/          # 智能体配置
│   ├── core/            # 核心引擎
│   │   ├── task-planner.ts    # 任务规划引擎
│   │   ├── tool-scheduler.ts  # 工具调度器
│   │   ├── memory.ts          # 双层记忆系统
│   │   └── error-handler.ts   # 异常处理器
│   ├── tools/           # 业务工具集
│   │   ├── document-parser.ts   # 文档解析工具
│   │   ├── param-comparator.ts  # 参数比对工具
│   │   ├── score-estimator.ts   # 得分估算工具
│   │   ├── risk-analyzer.ts     # 风险分析工具
│   │   └── report-generator.ts  # 报告生成工具
│   ├── integrations/    # 外部对接
│   │   └── knowledge-base.ts    # 知识库API对接
│   ├── types/           # 类型定义
│   └── index.ts         # 智能体主入口
├── showcase/            # 静态展示页面
│   ├── index.html
│   ├── css/style.css
│   └── js/main.js
├── docs/                # 配套文档
│   ├── USER_GUIDE.md
│   ├── DEPLOY_GUIDE.md
│   └── API_CONFIG.md
└── data/                # 数据存储
    └── templates/       # 参数库模板
```

## 技术栈

- TypeScript
- Node.js
- MonkeyCode AI Platform

## 配套文档

- [使用手册](docs/USER_GUIDE.md)
- [部署指南](docs/DEPLOY_GUIDE.md)
- [知识库API配置手册](docs/API_CONFIG.md)

## 许可证

MIT License
