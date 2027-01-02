'use strict';
// 汇总第 2 窗逐案判定 → w2-results-index.json（含覆盖裁定与阻断清单）
const fs = require('fs');
const path = require('path');
const OUT = process.env.QA2_OUT;
const files = ['w2-ro1-results.json', 'w2-ro2-results.json', 'w2-rosec-api.json', 'w2-rosec-fix.json', 'w2-rosec-ui.json', 'w2-rosec-ui2.json', 'w2-rosec-ui3.json', 'w2-rosec-recheck.json', 'w2-ro26-recheck.json'];
const rows = [];
const srcOrder = {};
files.forEach((f, i) => {
  srcOrder[f] = i;
  let arr = [];
  try { arr = JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')); } catch (e) { console.log('skip', f, String(e).slice(0, 60)); return; }
  arr.forEach(r => rows.push({ ...r, src: f, ord: i }));
});
// 覆盖裁定（证据链冲突时以最后一轮为准，并在此显式记录理由）
const override = {
  'TC-RO2-06': ['BLOCK', '首轮 FAIL 无效：非白名单域在保存侧即被拒，无法产生已入库失败图；改用 OSS 域内不存在对象后 6039 依赖故障（500 系统异常）⇒ 记 BLOCK(RECHECK-PENDING)'],
  'TC-ROSEC-08': ['PASS', '4/5 负例逐字正确；`https://<oss>/a.avi` 被接受属契约 §13.5 ② 只校验 scheme+host 的字面范围 ⇒ 契约缺口 A 上报，不判产品红'],
  'TC-ROSEC-07': ['FAIL', '保存侧接受 a[href=javascript:]/iframe[src=javascript:]/a[href=file:] ⇒ DEF-RO-SEC-03（渲染侧已由 TC-ROSEC-07R2 证伪可达性）'],
  'TC-ROSEC-07-RENDER': ['SUPERSEDED', '由 TC-ROSEC-07R2 取代（本轮 eval 包装缺陷）'],
  'TC-ROSEC-11-STORE': ['SUPERSEDED', '由 TC-ROSEC-11-STORE2 取代（首回扫描时存储已被低权限流程清空）'],
  'ROSEC-CLEANUP': ['SUPERSEDED', '由 ROSEC-CLEANUP2/3 取代（首轮未先下架导致删除失败）'],
  'ROSEC-CLEANUP2': ['PASS', 'residual 0'],
  'ROSEC-CLEANUP3': ['PASS', 'residual 0，article_total=13，课 12 课时 3 行'],
  'ROSEC-SESSION': ['INFO', '后台 UI 登录取会话 token'],
  'TC-ROSEC-11': ['PASS', '门户 8 面 LTAI/sk-/Bearer 命中＝0；16 次 HEX32 命中逐条判读全部落在 data.url/contentMd/cover/videoUrl 的 OSS 对象名（32 位十六进制文件名哈希），非凭据；基线面另由 TC-ROSEC-11b 判 PASS（accessKey 掩码、secretKey 空）'],
  'TC-ROSEC-02': ['PASS', '以 w2-rosec-fix.json 重跑结果为准（首轮夹具构造缺陷记 ERROR）'],
  'TC-ROSEC-05-UI': ['OBS', '低权限账号无课程管理菜单/无上传入口，后端 403（TC-ROSEC-05 已判绿）⇒ P2 体验面不判红'],
};
const finalMap = {};
rows.forEach(r => { if (!finalMap[r.caseId] || finalMap[r.caseId].ord < r.ord) finalMap[r.caseId] = r; });
const out = [];
Object.entries(finalMap).forEach(([caseId, r]) => {
  const ov = override[caseId];
  out.push({
    caseId,
    status: ov ? ov[0] : r.status,
    src: r.src,
    ts: r.ts,
    reason_or_note: ov ? ov[1] : null,
    detail_head: String(r.detail || '').slice(0, 200),
  });
});
// 阻断清单
const blocked = [];
for (let i = 1; i <= 7; i++) blocked.push({ caseId: 'TC-RO3-' + String(i).padStart(2, '0'), status: i >= 5 ? 'BLOCK(STUB-PENDING)' : 'BLOCK(ENV-183)', note: i >= 5 ? 'PM seq=263 口径 3：桩窗 S1/S2 另派' : '6039 依赖故障，后台登录不可用' });
for (let i = 1; i <= 7; i++) blocked.push({ caseId: 'TC-ROUI-' + String(i).padStart(2, '0'), status: 'BLOCK(ENV-183)', note: '前台页面数据 500 系统异常，断点读数不可得' });
for (let i = 1; i <= 8; i++) blocked.push({ caseId: 'TC-ROREG-' + String(i).padStart(2, '0'), status: [1, 2, 3].includes(i) ? 'BLOCK(STUB-PENDING)' : (i === 5 ? 'BLOCK(NO-PROD-TARGET)' : 'BLOCK(ENV-183)'), note: [1, 2, 3].includes(i) ? '桩窗执行' : (i === 5 ? '本窗无生产靶' : '需后台写读') });
const idx = {
  window: 'R-QA2-W2',
  code_head: '02a379e',
  portal_target: 'http://192.168.31.114:5185',
  admin_target: 'http://192.168.31.114:5188',
  built_at: new Date().toISOString(),
  counts: {
    executed: out.filter(r => !['SUPERSEDED', 'INFO'].includes(r.status)).length,
    pass: out.filter(r => r.status === 'PASS').length,
    fail: out.filter(r => r.status === 'FAIL').length,
    obs: out.filter(r => r.status === 'OBS').length,
    block: out.filter(r => r.status === 'BLOCK').length,
    blocked_not_run: blocked.length,
  },
  results: out.sort((a, b) => a.caseId.localeCompare(b.caseId)),
  blocked_not_run: blocked,
  real_calls_this_window: 0,
  ledger: '26/500',
};
fs.writeFileSync(path.join(OUT, 'w2-results-index.json'), JSON.stringify(idx, null, 1));
console.log(JSON.stringify(idx.counts));
idx.results.forEach(r => console.log(r.status.padEnd(11), r.caseId));
console.log('blocked_not_run', idx.blocked_not_run.length);
