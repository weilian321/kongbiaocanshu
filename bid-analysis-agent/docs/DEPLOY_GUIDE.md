# 投标参数智能分析智能体 - 部署指南

## 系统要求

| 项目 | 最低配置 | 推荐配置 |
|------|---------|---------|
| CPU | 4核 | 8核+ |
| 内存 | 8GB | 16GB+ |
| 磁盘 | 20GB | 50GB+ |
| Node.js | 18.0.0+ | 20.0.0+ |
| 操作系统 | Linux/Windows/macOS | Linux (Ubuntu 22.04) |

## 部署步骤

### 1. 环境准备

```bash
# 安装Node.js 20.x (Ubuntu)
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# 验证安装
node -v
npm -v
```

### 2. 项目部署

```bash
# 解压项目文件
mkdir -p /opt/bid-analysis-agent
cp -r ./* /opt/bid-analysis-agent/

# 进入项目目录
cd /opt/bid-analysis-agent

# 安装依赖
npm install

# 编译项目
npm run build
```

### 3. 配置

编辑 `agent/config/agent.json`，修改以下配置：

```json
{
  "knowledgeBase": {
    "apiEndpoint": "https://your-kb-api.company.com",
    "timeout": 30000,
    "retryCount": 3,
    "retryDelay": 1000,
    "maxRequestRate": 10
  },
  "memory": {
    "shortTerm": {
      "maxSessions": 50,
      "cacheTimeoutMinutes": 30
    },
    "longTerm": {
      "storagePath": "/data/long-term-memory.json",
      "autoSaveIntervalMinutes": 5
    }
  },
  "security": {
    "dataStorage": "local",
    "encryptSensitiveData": true,
    "auditLogEnabled": true,
    "userDataIsolation": true
  }
}
```

### 4. 启动服务

#### 直接启动

```bash
npm start
```

#### 使用PM2（推荐生产环境）

```bash
# 安装PM2
npm install -g pm2

# 启动
pm2 start dist/agent/index.js --name bid-analysis-agent

# 设置开机自启
pm2 save
pm2 startup
```

#### 使用Docker

```bash
# 构建镜像
docker build -t bid-analysis-agent .

# 运行容器
docker run -d \
  --name bid-analysis-agent \
  -p 3000:3000 \
  -v /data:/app/data \
  bid-analysis-agent
```

### 5. 验证部署

```bash
# 检查服务状态
curl http://localhost:3000/health

# 预期响应
# {"status":"ok","version":"1.0.0","uptime":123}
```

## 在MonkeyCode平台注册智能体

1. 登录MonkeyCode平台管理后台
2. 进入「智能体管理」->「注册新智能体」
3. 上传 `agent/config/agent.json` 配置文件
4. 配置服务地址为智能体部署地址
5. 完成注册后，即可在平台对话界面使用

## 数据目录结构

```
/data/
├── long-term-memory.json    # 长期记忆存储
├── reports/                  # 生成的报告文件
├── uploads/                  # 上传的招标文件
└── logs/                     # 运行日志
```

## 安全建议

1. 配置HTTPS访问，使用Nginx反向代理
2. 设置API访问频率限制
3. 定期备份长期记忆数据
4. 启用审计日志功能
5. 配置防火墙规则，限制访问来源

## 故障排查

### 服务无法启动

```bash
# 检查端口占用
lsof -i :3000

# 检查日志
pm2 logs bid-analysis-agent
```

### 文档解析失败

确保已安装必要的系统依赖：
```bash
apt-get install -y poppler-utils tesseract-ocr tesseract-ocr-chi-sim
```

### 知识库接口连接失败

```bash
# 测试网络连通性
curl -I https://your-kb-api.company.com

# 检查配置文件中的apiEndpoint是否正确
cat agent/config/agent.json | grep apiEndpoint
```
