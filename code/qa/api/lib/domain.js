// 门户域通用动作：注册/登录/查额度/查流水/取在线智能体等（全部走契约接口，不触库）。
'use strict';
const http = require('./http');
const { cfg } = require('./config');

let seq = 0;
function uniqueEmail(base) {
  seq += 1;
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 12);
  return `${cfg.prefix}${base || 'u'}${stamp}${seq}@qa.example.com`;
}

function strongPassword() {
  // 满足契约 02 §4.1：8-32 位、含字母与数字。随机生成，仅存在于内存/环境变量注入的账号才复用。
  return 'Qa1' + Math.random().toString(36).slice(2, 10) + Math.floor(Math.random() * 90 + 10);
}

async function registerUser(email, password) {
  const r = await http.post('/auth/portal/register', { email, password });
  return r;
}

async function loginUser(email, password) {
  const r = await http.post('/auth/portal/login', { email, password });
  return r;
}

async function adminLogin() {
  if (!cfg.admin) return null;
  const body = {
    username: cfg.admin.username,
    password: cfg.admin.password,
    clientId: cfg.admin.clientId,
    grantType: 'password',
  };
  const r = await http.post('/auth/login', body, { clientid: cfg.admin.clientId });
  return r;
}

/** 拉全部积分流水（分页聚合），用于账本一致性断言 */
async function fullLedger(token) {
  const rows = [];
  let pageNum = 1;
  for (;;) {
    const r = await http.get(`/auth/portal/me/ledger?pageNum=${pageNum}&pageSize=100`, { token });
    if (!r.r || r.r.code !== 200) break;
    rows.push(...(r.r.rows || []));
    if (rows.length >= (r.r.total || 0) || (r.r.rows || []).length === 0) break;
    pageNum += 1;
    if (pageNum > 20) break;
  }
  return rows;
}

async function me(token) {
  return http.get('/auth/portal/me', { token });
}

/** 契约 02 §3.13：在线智能体（列表口径即在线） */
async function listAgents(params = '') {
  return http.get(`/portal/public/agents?pageSize=100${params ? '&' + params : ''}`);
}

/** 找一个满足条件的智能体：free=有可用免费额度 / points=需积分可调用 / free_tool / shortage=余额不足 */
async function pickAgent(token, mode) {
  const r = await listAgents();
  if (!r.r || r.r.code !== 200) return null;
  const rows = r.r.rows || [];
  for (const a of rows) {
    const q = await http.get(`/portal/tool/agents/${a.id}/quote`, { token });
    if (!q.r || q.r.code !== 200) return { probe: q, agents: rows };
    const v = q.r.data || {};
    if (mode === 'free' && v.costPreview === 'free') return { agent: a, quote: v };
    if (mode === 'free_tool' && v.costPreview === 'free_tool') return { agent: a, quote: v };
    if (mode === 'points' && v.costPreview === 'points' && v.canInvoke) return { agent: a, quote: v };
    if (mode === 'shortage' && v.costPreview === 'points' && !v.canInvoke) return { agent: a, quote: v };
  }
  return { agent: null, agents: rows };
}

/** 用智能体详情 form 构造合法 inputs */
async function buildInputs(slug) {
  const r = await http.get(`/portal/public/agents/${slug}`);
  if (!r.r || r.r.code !== 200) return null;
  const fields = (r.r.data && r.r.data.form) || [];
  const inputs = {};
  for (const f of fields) {
    if (!f.required) continue;
    if (f.fieldType === 'number') inputs[f.fieldKey] = f.minValue != null ? f.minValue : 1;
    else if (f.fieldType === 'select') inputs[f.fieldKey] = f.options && f.options[0] ? f.options[0].value : '';
    else if (f.fieldType === 'textarea') inputs[f.fieldKey] = 'QA1 自动化测试输入 ' + Date.now();
    else inputs[f.fieldKey] = (f.defaultValue && String(f.defaultValue)) || '易运盈';
  }
  return { inputs, fields, detail: r.r.data };
}

function uuid() {
  // 客户端 requestNo：UUID v4（契约 02 §1.1）
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const sum = (rows) => rows.reduce((a, x) => a + Number(x.points || 0), 0);

module.exports = { uniqueEmail, strongPassword, registerUser, loginUser, adminLogin, fullLedger, me, listAgents, pickAgent, buildInputs, uuid, sum };
