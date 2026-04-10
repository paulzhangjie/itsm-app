const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// 工单路由
app.use('/api/tickets', require('./routes/tickets'));

// 页面路由
app.get('/submit', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'submit.html'));
});

app.get('/tickets', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'tickets.html'));
});

// 首页
app.get('/', (req, res) => {
  res.redirect('/submit');
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`ITSM 工单系统服务已启动：http://localhost:${PORT}`);
  console.log(`提交工单页面：http://localhost:${PORT}/submit`);
  console.log(`工单列表页面：http://localhost:${PORT}/tickets`);
});
