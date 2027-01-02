'use strict';
// 第 2 窗 · ROSEC 补丁轨：TC-ROSEC-02 重跑（夹具修正）+ TC-ROSEC-03b 应用层文案可达性 + TC-ROSEC-11 基线 OSS 配置逐行掩码
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;
const SEC = 'D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets';
const EV = [];
const ev = (f) => { EV.push(path.relative(L.OUT, f).replace(/\\/g, '/')); return EV[EV.length - 1]; };
let T = '';

function sizedPng(bytes) {
  const base = fs.readFileSync(path.join(SEC, 'fixtures', 'qa2-ok.png'));
  const p = path.join(SEC, 'fixtures', 'qa2-size-' + bytes + '.png');
  if (!fs.existsSync(p) || fs.statSync(p).size !== bytes) {
    const buf = Buffer.alloc(bytes);
    base.copy(buf, 0);
    fs.writeFileSync(p, buf);
  }
  return p;
}
async function up(file, bizType, name, token) {
  const fd = new FormData();
  fd.append('bizType', bizType);
  fd.append('file', new Blob([fs.readFileSync(file)], { type: /\.png$/.test(name) ? 'image/png' : 'video/mp4' }), name);
  return L.api('POST', '/portal/admin/media/upload', { token: token || T, form: fd });
}
function maskState(v) {
  if (v === null || v === undefined) return 'ABSENT';
  const s = String(v);
  if (s.length === 0) return 'EMPTY';
  if (/\*{2,}|x{3,}/i.test(s)) return 'MASKED(len=' + s.length + ')';
  return 'RAW(len=' + s.length + ')';
}

(async () => {
  T = await L.refreshAdminToken();
  const ossTotal = async () => (await L.api('GET', '/resource/oss/list?pageNum=1&pageSize=1', { token: T })).total;
  const MB = 1024 * 1024;
  const uploaded = [];

  /* ---------- TC-ROSEC-02 图片上限 4.9 / 5.0 / 5.1 MB ---------- */
  try {
    const cfg = await L.api('GET', '/system/config/configKey/portal.media.image.maxSizeMb', { token: T });
    const before = await ossTotal();
    const out = [];
    for (const b of [Math.floor(4.9 * MB), 5 * MB, Math.floor(5.1 * MB)]) {
      const r = await up(sizedPng(b), 'course', 'qa2-size-' + b + '.png');
      if (r.data && r.data.ossId) uploaded.push(r.data.ossId);
      out.push({ size_bytes: b, size_mb: +(b / MB).toFixed(2), http: r.status, code: r.code, msg: r.msg, oss_fileName: r.data && r.data.fileName ? 'present' : 'none' });
      await sleep(1300);
    }
    const after = await ossTotal();
    const expectedOver = '文件大小超过图片上限 ' + cfg.data + 'MB';
    const pass = out[0].code === 200 && out[2].code === 500 && out[2].msg === expectedOver;
    L.R('TC-ROSEC-02', pass ? 'PASS' : 'FAIL', JSON.stringify({ param: cfg.data, expected_over_text: expectedOver, responses: out, sys_oss_before: before, sys_oss_after: after, sys_oss_delta_over_size: after - before - (out[0].code === 200 ? 1 : 0), readmark: new Date().toISOString() }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-02', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-03b 应用层视频超限文案可达性（G2：临时把上限降到 1MB，用 2MB 合法 mp4 触发） ---------- */
  try {
    const row = await L.api('GET', '/system/config/2200000000000003013', { token: T });
    const g2_before = row.data.configValue;
    const put = (val) => L.api('PUT', '/system/config', { token: T, body: { configId: '2200000000000003013', configKey: row.data.configKey, configName: row.data.configName, configValue: String(val), configType: row.data.configType, remark: row.data.remark } });
    const setRes = await put(1);
    await sleep(1500);
    const pol = await L.api('GET', '/portal/public/media/policy');
    const small = path.join(SEC, 'fixtures', 'qa2-clip.mp4'); // 2,097,152 B
    const r2 = await up(small, 'course', 'qa2-clip.mp4');
    await sleep(1300);
    const rb = await put(g2_before);
    await sleep(1500);
    const pol2 = await L.api('GET', '/portal/public/media/policy');
    const g2_after = (await L.api('GET', '/system/config/2200000000000003013', { token: T })).data.configValue;
    const appText = r2.msg === '文件大小超过视频上限 1MB';
    L.R('TC-ROSEC-03b', appText && g2_after === g2_before ? 'PASS' : 'FAIL', JSON.stringify({ purpose: '隔离容器 30MB 上限与应用层 200MB 校验：应用层文案在 <30MB 区间可达即证明 TC-ROSEC-03 的拒绝来自容器 multipart 上限', G2: { before: g2_before, set_1_code: setRes.code, policy_video_max_after_set: pol.data, rollback_code: rb.code, after: g2_after, policy_after_rollback: pol2.data }, upload_2MB_with_limit_1MB: { http: r2.status, code: r2.code, msg: r2.msg }, expected_text: '文件大小超过视频上限 1MB' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-03b', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-11b 基线 /resource/oss/config 掩码逐行判定 + 智能体面（B 模式）凭据零回显 ---------- */
  try {
    const ossCfg = await L.api('GET', '/resource/oss/config/list?pageNum=1&pageSize=10', { token: T });
    const rows = (ossCfg.rows || []).map((r) => ({
      ossConfigId: String(r.ossConfigId), configKey_present: r.configKey !== undefined, endpoint: r.endpoint, region: r.region, bucketName: r.bucketName,
      accessKey: maskState(r.accessKey), secretKey: maskState(r.secretKey), isDefault: r.isDefault, remark_len: r.remark ? String(r.remark).length : 0,
    }));
    // 智能体 B 模式面（当前 20010 为种子态，同时扫 A 面）
    const ag = await L.api('GET', '/portal/admin/agent/list?pageNum=1&pageSize=20', { token: T });
    const det = await L.api('GET', '/portal/admin/agent/20010', { token: T });
    const rawScan = (o) => {
      const s = JSON.stringify(o || {});
      return { LTAI: (s.match(/\bLTAI[A-Za-z0-9]{4,}\b/g) || []).length, sk: (s.match(/\bsk-[A-Za-z0-9]{8,}\b/g) || []).length, bearer: (s.match(/Bearer\s+(?!YOUR_API_KEY)[A-Za-z0-9+/_\-.~]{24,}/g) || []).length, key_field_present: /"(accessKey|secretKey|apiKey|appKey|accessKeyId)"/.test(s) };
    };
    const rawEcho = rows.filter(r => /^RAW\(len=[1-9]/.test(r.accessKey) || /^RAW\(len=[1-9]/.test(r.secretKey));
    L.R('TC-ROSEC-11b', (rows.length > 0 && rawEcho.length === 0) ? 'PASS' : 'FAIL', JSON.stringify({ raw_echo_rows: rawEcho.map(r => r.ossConfigId), oss_config_rows: rows, agent_list_scan: rawScan(ag.body), agent_20010_detail_scan: rawScan(det.body), note: '按 G3：基线 /resource/oss/config 若回显 accessKey/secretKey 原文＝P1 判缺陷；此处只报状态与原长，不贴值' }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-11b', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  try {
    if (uploaded.length) { const d = await L.api('DELETE', '/resource/oss/' + uploaded.join(','), { token: T }); console.log('oss cleanup', d.code, d.msg); }
  } catch (e) { }
  fs.writeFileSync(path.join(L.OUT, 'w2-rosec-fix.json'), JSON.stringify(L.results.slice(-3), null, 1));
  console.log('\n==== ROSEC-FIX ====');
  L.results.slice(-3).forEach(r => console.log(r.status, r.caseId, String(r.detail).slice(0, 400)));
})();
