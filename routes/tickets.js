const express = require('express');
const router = express.Router();
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 飞书配置
const BASE_TOKEN = process.env.LARK_BASE_TOKEN;
const TABLE_ID = process.env.LARK_TABLE_ID;
const TEMP_DIR = path.join(__dirname, '..', '.tmp');

// 确保临时目录存在
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

/**
 * 字段 ID 映射
 */
const fieldIds = {
  '员工 ID': 'fld0eKLash',
  '工单编号': 'flddskmN8C',
  '标题': 'fldQoubMQI',
  '提交人': 'fldfom280Y',
  '描述': 'fldr7EWI0L',
  '优先级': 'fldCtOtXSW',
  '状态': 'fldSa53xHy',
  '类型': 'fldH0RTfgD',
  '处理人': 'fldxf6jqfK',
  '解决方案': 'fldgCq8x4Z',
  '解决时间': 'fldFI4S9pO',
};

/**
 * 生成工单编号
 */
function generateTicketNo() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `TKT-${dateStr}-${random}`;
}

/**
 * 调用 lark-cli 执行 Bitable API 操作（使用临时文件传递 JSON）
 */
function callLarkCli(args, jsonPayload = null) {
  try {
    let jsonArg = '';
    if (jsonPayload) {
      // 创建临时文件传递 JSON（使用相对路径）
      const tempFile = path.join(TEMP_DIR, `lark-${Date.now()}.json`);
      fs.writeFileSync(tempFile, JSON.stringify(jsonPayload), 'utf-8');

      // 使用相对于工作目录的路径
      const relativePath = path.relative(process.cwd(), tempFile);
      jsonArg = `@${relativePath}`;

      try {
        const result = execSync(`lark-cli ${args} --json ${jsonArg}`, {
          encoding: 'utf-8',
          env: { ...process.env },
          cwd: process.cwd(),
          timeout: 30000,
        });
        return JSON.parse(result);
      } finally {
        // 清理临时文件
        try { fs.unlinkSync(tempFile); } catch (e) {}
      }
    } else {
      const result = execSync(`lark-cli ${args}`, {
        encoding: 'utf-8',
        env: { ...process.env },
        timeout: 30000,
      });
      return JSON.parse(result);
    }
  } catch (error) {
    if (error.stdout) {
      try {
        return JSON.parse(error.stdout);
      } catch (e) {
        throw new Error(error.message);
      }
    }
    throw new Error(error.message);
  }
}

/**
 * POST /api/tickets - 创建工单
 */
router.post('/', async (req, res) => {
  try {
    const { title, description, priority, type, submitterId, employeeId } = req.body;

    const ticketNo = generateTicketNo();

    // 构建 fields JSON
    const fields = {
      [fieldIds['工单编号']]: ticketNo,
      [fieldIds['标题']]: title,
      [fieldIds['描述']]: description,
      [fieldIds['优先级']]: priority || '中',
      [fieldIds['类型']]: type || '其他',
      [fieldIds['状态']]: '新建',
      [fieldIds['员工 ID']]: employeeId || '',
    };

    // 调用 lark-cli 创建记录
    const cmd = `base +record-upsert --base-token ${BASE_TOKEN} --table-id "${TABLE_ID}"`;
    const result = callLarkCli(cmd, fields);

    if (result.ok) {
      res.json({
        success: true,
        message: '工单创建成功',
        data: result.data,
        ticketNo: ticketNo,
      });
    } else {
      throw new Error(result.error?.message || '创建失败');
    }
  } catch (error) {
    console.error('创建工单失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '创建工单失败',
    });
  }
});

/**
 * GET /api/tickets - 获取工单列表
 */
router.get('/', async (req, res) => {
  try {
    const cmd = `base +record-list --base-token ${BASE_TOKEN} --table-id "${TABLE_ID}"`;
    const result = callLarkCli(cmd);

    if (result.ok) {
      res.json({
        success: true,
        data: result.data,
      });
    } else {
      throw new Error(result.error?.message || '获取失败');
    }
  } catch (error) {
    console.error('获取工单列表失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取工单列表失败',
    });
  }
});

/**
 * GET /api/tickets/:id - 获取单个工单
 */
router.get('/:id', async (req, res) => {
  try {
    const recordId = req.params.id;

    const cmd = `base +record-get --base-token ${BASE_TOKEN} --table-id "${TABLE_ID}" --record-id "${recordId}"`;
    const result = callLarkCli(cmd);

    if (result.ok) {
      res.json({
        success: true,
        data: result.data,
      });
    } else {
      throw new Error(result.error?.message || '获取失败');
    }
  } catch (error) {
    console.error('获取工单详情失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '获取工单详情失败',
    });
  }
});

/**
 * PUT /api/tickets/:id - 更新工单
 */
router.put('/:id', async (req, res) => {
  try {
    const recordId = req.params.id;
    const { status, solution } = req.body;

    const fields = {};
    if (status) fields[fieldIds['状态']] = status;
    if (solution) fields[fieldIds['解决方案']] = solution;

    const cmd = `base +record-upsert --base-token ${BASE_TOKEN} --table-id "${TABLE_ID}" --record-id "${recordId}"`;
    const result = callLarkCli(cmd, fields);

    if (result.ok) {
      res.json({
        success: true,
        message: '工单更新成功',
        data: result.data,
      });
    } else {
      throw new Error(result.error?.message || '更新失败');
    }
  } catch (error) {
    console.error('更新工单失败:', error);
    res.status(500).json({
      success: false,
      message: error.message || '更新工单失败',
    });
  }
});

module.exports = router;
