FROM node:20-alpine

WORKDIR /app

# 复制 package 文件
COPY package*.json ./

# 安装依赖
RUN npm install --production

# 复制应用代码
COPY . .

# 创建临时目录
RUN mkdir -p .tmp

# 暴露端口
EXPOSE 3001

# 启动应用
CMD ["node", "server.js"]
