# ITSM 工单系统部署指南

## 部署到云服务器

### 方案一：部署到 VPS（推荐）

#### 1. 准备服务器
- 阿里云/腾讯云/AWS 等云服务器
- 系统：Ubuntu 20.04+ 或 Windows Server
- 配置：1 核 2G 即可

#### 2. 上传代码
```bash
# 在服务器上创建目录
mkdir -p /opt/itsm-app
cd /opt/itsm-app

# 复制项目文件（从本地上传）
# 可以使用 scp 或 git
```

#### 3. 安装 Node.js
```bash
# Ubuntu
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# 或 Windows: 下载安装 https://nodejs.org
```

#### 4. 安装依赖
```bash
npm install
```

#### 5. 配置环境变量
编辑 `.env` 文件：
```
LARK_APP_ID=cli_a952d36a1f38dbb5
LARK_APP_SECRET=yq7X2RZD6GJJc4qehSp7zdEJfgfQMo1k
LARK_BASE_TOKEN=OQUlboWo8aOEzOsfbCacFTXanpd
LARK_TABLE_ID=tblJh56bLSiNnrL6
PORT=3001
LARK_IDENTITY=bot
```

**注意**：使用 bot 身份需要在飞书开放平台开通应用身份权限

#### 6. 使用 PM2 管理进程
```bash
npm install -g pm2

pm2 start server.js --name itsm-app
pm2 save
pm2 startup
```

#### 7. 配置 Nginx 反向代理
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

### 方案二：部署到 PaaS 平台

#### 部署到 Vercel

1. 安装 Vercel CLI：
```bash
npm install -g vercel
```

2. 部署：
```bash
cd itsm-app
vercel login
vercel --prod
```

3. 配置环境变量（在 Vercel 控制台）：
- LARK_APP_ID
- LARK_APP_SECRET
- LARK_BASE_TOKEN
- LARK_TABLE_ID
- LARK_IDENTITY=bot

#### 部署到 Railway

1. 访问 https://railway.app
2. 创建新项目，选择 "Deploy from GitHub repo"
3. 连接你的 GitHub 仓库
4. 配置环境变量
5. 自动部署

#### 部署到 Zeabur

1. 访问 https://zeabur.com
2. 创建服务，选择 Node.js
3. 连接 GitHub 仓库
4. 配置环境变量

---

### 方案三：使用 Docker 部署

#### 创建 Dockerfile

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 3001

CMD ["node", "server.js"]
```

#### 构建和运行

```bash
docker build -t itsm-app .
docker run -d -p 3001:3001 \
  -e LARK_APP_ID=cli_a952d36a1f38dbb5 \
  -e LARK_APP_SECRET=your_secret \
  -e LARK_BASE_TOKEN=OQUlboWo8aOEzOsfbCacFTXanpd \
  -e LARK_TABLE_ID=tblJh56bLSiNnrL6 \
  itsm-app
```

---

## 飞书应用配置

### 1. 更新应用首页地址

部署后，在飞书开放平台更新：
- 应用首页：`https://your-domain.com`
- 回调地址（如需要）：`https://your-domain.com/callback`

### 2. 配置应用身份权限

在飞书开放平台：
1. 进入"权限管理" → "应用身份权限"
2. 开通以下权限：
   - `base:record:read` - 读取记录
   - `base:record:write` - 写入记录
   - `base:table:read` - 读取表格
   - `contact:user.base:readonly` - 读取用户信息
   - `im:message` - 发送消息

### 3. 发布到工作台

1. 进入"版本管理"
2. 创建新版本
3. 点击"发布到工作台"
4. 选择可见范围
5. 确认发布

---

## 推荐使用

**个人/小团队测试**：使用本地运行 + localtunnel（临时）

**正式使用**：
- 有技术能力：部署到 VPS + PM2 + Nginx
- 无运维能力：部署到 Vercel/Railway/Zeabur

**企业使用**：
- 部署到公司私有云
- 配置 HTTPS
- 集成企业单点登录
