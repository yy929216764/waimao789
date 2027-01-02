// 第 1 执行窗启动器：凭据只从 183 本机未跟踪文件读入环境变量，绝不打印值。
'use strict';
const fs = require('fs');
const path = require('path');
const SHARED = 'D:/work/workspace/yiyunying_work/shared';
function readKv(file) {
  const o = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m) o[m[1].toLowerCase()] = m[2].trim();
  }
  return o;
}
const intg = readKv(path.join(SHARED, 'qa1-integration-sys_user.txt'));
const low = readKv(path.join(SHARED, 'qa1-lowpriv-sys_user.txt'));
const ops = readKv(path.join(SHARED, 'qa1-portalops-sys_user.txt'));
process.env.QA_BASE_URL = process.env.QA_BASE_URL || 'http://192.168.31.183:6039';
if (intg.username) {
  process.env.QA1_ADMIN_USER = intg.username;
  process.env.QA1_ADMIN_PASSWORD = intg.password;
  process.env.QA1_ADMIN_CLIENT = intg.clientId || intg.clientid || 'pc';
  process.env.QA1_ADMIN_TENANT = '000000';
}
if (low.username) { process.env.QA1_LOW_USER = low.username; process.env.QA1_LOW_PASS = low.password; }
if (ops.username) { process.env.QA1_OPS_USER = ops.username; process.env.QA1_OPS_PASS = ops.password; }
const OV = 'C:/Users/yy/.qoderwake/data/cloud-conversations/conv_01mb8wm39r9w0c4992wgxk4ns7/workers/f9ed6500ae40/be2-ops/local-overrides.properties';
if (fs.existsSync(OV)) {
  for (const line of fs.readFileSync(OV, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^spring\.datasource\.dynamic\.datasource\.master\.password=(.*)$/);
    if (m) process.env.QA1_DB_PASSWORD = m[1];
  }
}
process.env.QA1_DB_HOST = '192.168.31.114';
process.env.QA1_DB_PORT = '3306';
process.env.QA1_DB_USER = 'portal_app';
process.env.QA1_DB_NAME = 'waimao789';
console.log('[env]', {
  admin: !!process.env.QA1_ADMIN_USER, low: !!process.env.QA1_LOW_USER, ops: !!process.env.QA1_OPS_USER,
  db: !!process.env.QA1_DB_PASSWORD, base: process.env.QA_BASE_URL,
  liveInvoke: process.env.QA1_RUN_LIVE_INVOKE || '0', f14approved: process.env.QA1_F14_APPROVED || '0',
});
require('./run.js');
