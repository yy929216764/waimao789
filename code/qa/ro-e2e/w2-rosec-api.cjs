'use strict';
// 第 2 窗 · ROSEC 域接口轨（TC-ROSEC-01/02/03/04/05/06/11）
// 安全红线：本脚本只输出「命中数 + 字段路径」，禁止把疑似凭据原值写入任何证据文件。
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');
const U = require('./ui.cjs');
const sleep = U.sleep;
const FX = L.makeFixtures();
const EV = [];
const ev = (f) => { EV.push(path.relative(L.OUT, f).replace(/\\/g, '/')); return EV[EV.length - 1]; };
let T = '';
const OSS_HOST = 'super-trade-fat.oss-cn-beijing.aliyuncs.com';

/* ---- 尺寸夹具（PNG 合法头 + tEXt 填充，落仓库外 SEC 目录） ---- */
function pngAt(bytes) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(25);
  sig.copy(ihdr, 0);
  ihdr.writeUInt32BE(13, 8);
  ihdr.write('IHDR', 12);
  ihdr.writeUInt32BE(8, 16); ihdr.writeUInt32BE(8, 20);
  ihdr.writeUInt32BE(0, 24);
  const iend = Buffer.concat([Buffer.from([0, 0, 0, 0, 73, 69, 78, 68]), Buffer.from([174, 66, 96, 130])]);
  let head = Buffer.concat([sig, ihdr, iend]);
  const pad = bytes - head.length;
  if (pad < 12) return head;
  const data = Buffer.alloc(pad - 12, 0x61);
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write('tEXt', 4);
  data.copy(chunk, 8);
  return Buffer.concat([sig, ihdr, chunk, iend]);
}
function bigFile(name, bytes) {
  const p = path.join(L.SEC || 'D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets', 'fixtures', name);
  if (!fs.existsSync(p) || fs.statSync(p).size !== bytes) {
    const fd = fs.openSync(p, 'w');
    fs.writeFileSync(fd, Buffer.alloc(1024 * 1024));
    fs.ftruncateSync(fd, bytes);
    fs.closeSync(fd);
  }
  return p;
}
/* ---- 上传：可伪装 content-type ---- */
async function up(file, bizType, opts = {}) {
  const fd = new FormData();
  if (bizType !== null) fd.append('bizType', bizType);
  if (file) {
    const buf = fs.readFileSync(file.path || file);
    const type = opts.mime || (/\.(png|jpe?g|webp|gif)$/i.test(opts.name || file.path || file) ? 'image/png' : 'video/mp4');
    fd.append('file', new Blob([buf], { type }), opts.name || path.basename(file.path || file));
  }
  return L.api('POST', '/portal/admin/media/upload', { token: opts.token || T, form: fd });
}
function pngReal(bytes) { // 4.9/5.0/5.1MB 真实可解析 PNG
  const body = pngAt(bytes);
  const p = path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-' + bytes + '.png');
  if (!fs.existsSync(p) || fs.statSync(p).size !== bytes) fs.writeFileSync(p, body);
  return p;
}
/* ---- 凭据扫描：只返回命中数与字段路径 ---- */
const PATTERNS = {
  LTAI: /\bLTAI[A-Za-z0-9]{4,}\b/,
  SK_PREFIX: /\bsk-[A-Za-z0-9]{8,}\b/,
  HEX32: /(^|[^0-9a-zA-Z])[0-9a-f]{32}(?![0-9a-zA-Z])/,
  BEARER: /Bearer\s+(?!YOUR_API_KEY)[A-Za-z0-9+/_\-.~]{24,}/,
};
function scan(obj) {
  const hits = {};
  for (const k of Object.keys(PATTERNS)) hits[k] = { count: 0, paths: [] };
  (function walk(v, p) {
    if (typeof v === 'string') {
      for (const k of Object.keys(PATTERNS)) {
        const m = v.match(new RegExp(PATTERNS[k].source, 'g'));
        if (m) { hits[k].count += m.length; if (hits[k].paths.length < 6) hits[k].paths.push(p); }
      }
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '[' + i + ']'));
    else if (v && typeof v === 'object') for (const kk of Object.keys(v)) walk(v[kk], p ? p + '.' + kk : kk);
  })(obj, '');
  return hits;
}
function merge(a, b) {
  for (const k of Object.keys(b)) {
    if (!a[k]) a[k] = { count: 0, paths: [] };
    a[k].count += b[k].count;
    for (const p of b[k].paths) if (!a[k].paths.includes(p) && a[k].paths.length < 8) a[k].paths.push(p);
  }
  return a;
}

(async () => {
  T = await L.refreshAdminToken();
  const ossTotal = async () => (await L.api('GET', '/resource/oss/list?pageNum=1&pageSize=1', { token: T })).total;

  /* ---------- 参数原值（G2：逐字断言要用当前参数值） ---------- */
  const cfgs = {};
  for (const [key, id] of Object.entries({ imageMax: '2200000000000003012', videoMax: '2200000000000003013', imgExts: '2200000000000003014', videoExts: '2200000000000003015', allowed: '2200000000000003016' })) {
    const r = await L.api('GET', '/system/config/configKey/portal.media.' + ({ imageMax: 'image.maxSizeMb', videoMax: 'video.maxSizeMb', imgExts: 'image.extensions', videoExts: 'video.extensions', allowed: 'allowedDomains' })[key], { token: T });
    cfgs[key] = r.data;
    await sleep(200);
  }
  const MSG_EXT = '不支持的文件类型，仅支持图片 ' + cfgs.imgExts + ' 或视频 ' + cfgs.videoExts;
  fs.writeFileSync(path.join(L.OUT, 'rosec-params.json'), JSON.stringify({ cfgs, MSG_EXT, readmark: new Date().toISOString() }, null, 1));
  ev(path.join(L.OUT, 'rosec-params.json'));

  /* ---------- TC-ROSEC-01 非法扩展名（含伪装 content-type） ---------- */
  try {
    const before = await ossTotal();
    const cases = [['qa2-bad.svg', 'image/svg+xml'], ['qa2-bad.exe', 'application/x-msdownload'], ['qa2-bad.txt', 'text/plain'], ['qa2-bad.html', 'image/png']];
    const out = [];
    for (const [f, mime] of cases) {
      const fp = f === 'qa2-bad.html' ? path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-fake-html-as-png.html') : path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', f);
      if (!fs.existsSync(fp)) fs.writeFileSync(fp, '<html><body>qa2</body></html>');
      const r = await up(fp, 'course', { name: f, mime });
      out.push({ file: f, sent_mime: mime, http: r.status, code: r.code, msg: r.msg, exact_text: r.msg === MSG_EXT });
      await sleep(1250);
    }
    const after = await ossTotal();
    const allRejected = out.every(x => x.code === 500 && x.exact_text);
    L.R('TC-ROSEC-01', allRejected && after === before ? 'PASS' : 'FAIL', JSON.stringify({ sent_as_html_disguised_png: out[3].sent_mime, responses: out, sys_oss_before: before, sys_oss_after: after, sys_oss_delta: after - before, contract_text: MSG_EXT }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-01', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-02 图片大小上限（4.9 / 5.0 / 5.1 MB） ---------- */
  const uploadedOss = [];
  try {
    const MB = 1024 * 1024;
    const out = [];
    for (const b of [Math.floor(4.9 * MB), 5 * MB, Math.floor(5.1 * MB)]) {
      const fp = pngReal(b);
      const r = await up(fp, 'course', { name: 'qa2-' + b + '.png', mime: 'image/png' });
      if (r.code === 200 && r.data && r.data.ossId) uploadedOss.push(r.data.ossId);
      out.push({ size_bytes: b, size_mb: +(b / MB).toFixed(2), http: r.status, code: r.code, msg: r.msg, ossId_present: !!(r.data && r.data.ossId) });
      await sleep(1300);
    }
    const okBelow = out[0].code === 200;
    const boundary = out[1];
    const over = out[2];
    const overText = over.msg === '文件大小超过图片上限 ' + cfgs.imageMax + 'MB';
    const before2 = await ossTotal();
    L.R('TC-ROSEC-02', okBelow && over.code === 500 && overText ? 'PASS' : 'FAIL', JSON.stringify({ param_value: cfgs.imageMax, responses: out, boundary_reading: boundary.msg, sys_oss_total_after_rejects: before2, readmark: new Date().toISOString() }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-02', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-03 视频上限 200MB 可达性（容器 multipart 上限交叉验证） ---------- */
  try {
    const MB = 1024 * 1024;
    // 31MB：契约允许（<200MB），但 application.yml max-file-size=30MB → 观察真实拒绝面
    const f31 = bigFile('qa2-31mb.mp4', 31 * MB);
    const r31 = await up(f31, 'course', { name: 'qa2-31mb.mp4' });
    await sleep(1300);
    // 把 video.maxSizeMb 临时降到 20（G2：记原值→改→测→回滚），验证应用层逐字文案是否可达
    const cfgRow = await L.api('GET', '/system/config/2200000000000003013', { token: T });
    const putCfg = (val) => L.api('PUT', '/system/config', { token: T, body: Object.assign({}, cfgRow.data, { configId: '2200000000000003013', configValue: String(val) }) });
    const g2_before = cfgRow.data.configValue;
    const setRes = await putCfg(20);
    await sleep(1400);
    const policyNow = await L.api('GET', '/portal/public/media/policy');
    let r31b = null, r31err = null;
    try { r31b = await up(f31, 'course', { name: 'qa2-31mb.mp4' }); } catch (e) { r31err = String(e).slice(0, 160); }
    await sleep(1200);
    const rollback = await putCfg(g2_before);
    await sleep(1400);
    const g2_after = (await L.api('GET', '/system/config/2200000000000003013', { token: T })).data.configValue;
    const appText = r31b && r31b.msg === '文件大小超过视频上限 20MB';
    if (r31.code === 200 && r31.data && r31.data.ossId) uploadedOss.push(r31.data.ossId);
    const containerBlocked = r31.code !== 200 || r31err !== null;
    const cleanRollback = g2_after === g2_before && rollback.code === 200;
    // 判定：契约允许的 31MB（<200MB）必须能上传；且应用层逐字文案在生产参数下可达
    const pass = r31.code === 200 && appText && cleanRollback;
    L.R('TC-ROSEC-03', pass ? 'PASS' : 'FAIL', JSON.stringify({
      param_video_maxSizeMb: g2_before, container_limit_evidence: 'docs: code/ruoyi-ai/ruoyi-admin/src/main/resources/application.yml:125 max-file-size=30MB / :127 max-request-size=40MB',
      upload_31mb_contract_legal: { http: r31.status, code: r31.code, msg: r31.msg, transport_error: r31err },
      G2: { before: g2_before, set_20_code: setRes.code, policy_now: policyNow.data && policyNow.data.videoMaxSizeMb, rollback_code: rollback.code, after: g2_after },
      upload_31mb_with_limit_20: r31b ? { http: r31b.status, code: r31b.code, msg: r31b.msg } : null,
      app_level_text_reachable: !!appText,
      finding: '契约默认 video.maxSizeMb=200，但容器 max-file-size=30MB 先行拦截 ⇒ 30–200MB 区间视频无法上传，且「文件大小超过视频上限 200MB」逐字文案在生产参数下不可达',
    }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-03', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-04 空文件 / 非法 bizType ---------- */
  try {
    const noFile = await L.api('POST', '/portal/admin/media/upload', { token: T, form: (() => { const fd = new FormData(); fd.append('bizType', 'course'); return fd; })() });
    await sleep(1200);
    const empty = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-empty.png'), 'course');
    await sleep(1200);
    const lesson = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), 'lesson');
    await sleep(1200);
    const blank = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), '');
    await sleep(1200);
    const missing = await L.api('POST', '/portal/admin/media/upload', { token: T, form: (() => { const fd = new FormData(); fd.append('file', new Blob([fs.readFileSync(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'))], { type: 'image/png' }), 'qa2-ok.png'); return fd; })() });
    await sleep(1200);
    const bogus = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), 'course/../x');
    await sleep(1200);
    const okCtrl = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), 'article');
    if (okCtrl.data && okCtrl.data.ossId) uploadedOss.push(okCtrl.data.ossId);
    const e1 = noFile.msg === '上传文件不能为空' && empty.msg === '上传文件不能为空';
    const bizRejected = [lesson, blank, missing, bogus].every(x => x.msg === '业务类型不合法');
    L.R('TC-ROSEC-04', e1 && bizRejected && okCtrl.code === 200 ? 'PASS' : 'FAIL', JSON.stringify({ no_file: { code: noFile.code, msg: noFile.msg }, zero_byte: { code: empty.code, msg: empty.msg }, bizType_lesson: { code: lesson.code, msg: lesson.msg, accepted_by_impl: lesson.code === 200 }, bizType_empty: { code: blank.code, msg: blank.msg }, bizType_missing: { code: missing.code, msg: missing.msg }, bizType_bogus: { code: bogus.code, msg: bogus.msg }, control_article: { code: okCtrl.code, url: okCtrl.data && String(okCtrl.data.url).slice(0, 40) } }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-04', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-05 越权上传 → 403 ---------- */
  try {
    const lp = JSON.parse(fs.readFileSync(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets', 'lowpriv_acct.json'), 'utf8'));
    const lg = await L.adminLogin(lp.userName, lp.password);
    const before = await ossTotal();
    const u1 = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), 'course', { token: lg.token });
    await sleep(1200);
    const u2 = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), 'article', { token: lg.token });
    await sleep(1200);
    // 同账号是否也拿不到课程/资讯写接口（越权面一致性）
    const w1 = await L.api('POST', '/portal/admin/course/12/lesson', { token: lg.token, body: { title: 'qa2-E2E越权课时', contentType: '2', contentMd: 'x', durationSeconds: 60 } });
    await sleep(1200);
    const w2 = await L.api('POST', '/portal/admin/news', { token: lg.token, body: { channelId: '1', title: 'qa2-E2E越权资讯', content: 'x', sourceName: 'qa2', publishDate: '2027-01-02', status: '1', isDraft: '1', top: false } });
    await sleep(1200);
    const after = await ossTotal();
    const is403 = (x) => x.status === 403 || x.code === 403;
    L.R('TC-ROSEC-05', (is403(u1) && is403(u2)) ? 'PASS' : 'FAIL', JSON.stringify({ account: lp.userName, roleKey: lp.roleKey, login: lg.code ? lg.code : 200, upload_course: { http: u1.status, code: u1.code, msg: u1.msg }, upload_article: { http: u2.status, code: u2.code, msg: u2.msg }, lesson_write: { http: w1.status, code: w1.code, msg: w1.msg }, article_write: { http: w2.status, code: w2.code, msg: w2.msg }, sys_oss_delta: after - before, readmark: new Date().toISOString() }), EV.slice());
    L.secret('lowpriv_token', lg.token);
  } catch (e) { L.R('TC-ROSEC-05', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-06 门户令牌 vs 后台接口隔离 ---------- */
  try {
    const pa = JSON.parse(fs.readFileSync(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets', 'portal_acct.json'), 'utf8'));
    const pl = await L.portalLogin(pa.email, pa.password);
    const PT = pl.token || (pl.data && pl.data.access_token);
    const before = await ossTotal();
    const u = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), 'course', { token: PT });
    await sleep(1200);
    const lesson = await L.api('POST', '/portal/admin/course/12/lesson', { token: PT, body: { title: 'qa2-E2E门户令牌课时', contentType: '2', contentMd: 'x', durationSeconds: 60 } });
    await sleep(1200);
    const list = await L.api('GET', '/portal/admin/course/list?pageNum=1&pageSize=1', { token: PT });
    await sleep(1200);
    const noTok = await L.api('GET', '/portal/admin/course/list?pageNum=1&pageSize=1');
    const adminOnPublic = await L.api('GET', '/portal/public/courses', { token: T });
    const after = await ossTotal();
    const denied = (x) => x.status === 401 || x.status === 403 || x.code === 401 || x.code === 403;
    L.R('TC-ROSEC-06', denied(u) && denied(lesson) && denied(list) && denied(noTok) && adminOnPublic.code === 200 && after === before ? 'PASS' : 'FAIL', JSON.stringify({ portal_login_code: pl.code, portal_token_len: PT ? PT.length : 0, upload: { http: u.status, code: u.code, msg: u.msg }, lesson_add: { http: lesson.status, code: lesson.code, msg: lesson.msg }, admin_list_with_portal_token: { http: list.status, code: list.code, msg: list.msg }, admin_list_anon: { http: noTok.status, code: noTok.code }, admin_token_on_public: { http: adminOnPublic.code, courses: (adminOnPublic.data || []).length }, sys_oss_delta: after - before }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-06', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- TC-ROSEC-11 凭据零回显扫描（只报命中数 + 字段路径） ---------- */
  try {
    const surfaces = {};
    const add = (name, obj) => { surfaces[name] = scan(obj); };
    const upR = await up(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets/fixtures', 'qa2-ok.png'), 'course');
    if (upR.data && upR.data.ossId) uploadedOss.push(upR.data.ossId);
    add('POST_/portal/admin/media/upload', upR.body);
    await sleep(1200);
    add('GET_/portal/public/media/policy', (await L.api('GET', '/portal/public/media/policy')).body);
    add('GET_/portal/admin/course/12/lesson/list', (await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T })).body);
    const ll = await L.api('GET', '/portal/admin/course/12/lesson/list', { token: T });
    const lid = (ll.rows && ll.rows[0] && ll.rows[0].id) || 41028;
    add('GET_lesson_detail', (await L.api('GET', '/portal/admin/course/12/lesson/' + lid, { token: T })).body);
    add('GET_article_edit_echo', (await L.api('GET', '/portal/admin/news/17', { token: T })).body);
    add('GET_agent_list', (await L.api('GET', '/portal/admin/agent/list?pageNum=1&pageSize=20', { token: T })).body);
    add('GET_agent_20010_detail', (await L.api('GET', '/portal/admin/agent/20010', { token: T })).body);
    add('GET_operlog_list', (await L.api('GET', '/monitor/operlog/list?pageNum=1&pageSize=20', { token: T })).body);
    const pa = JSON.parse(fs.readFileSync(path.join('D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets', 'portal_acct.json'), 'utf8'));
    const pl = await L.portalLogin(pa.email, pa.password);
    const PT = pl.token || (pl.data && pl.data.access_token);
    const rec = await L.api('GET', '/portal/points/records?pageNum=1&pageSize=20', { token: PT });
    add('GET_portal_points_records', rec.body || { note: rec.status });
    // 汇总门户新增接口面
    const portalFaces = ['POST_/portal/admin/media/upload', 'GET_/portal/public/media/policy', 'GET_/portal/admin/course/12/lesson/list', 'GET_lesson_detail', 'GET_article_edit_echo', 'GET_agent_list', 'GET_agent_20010_detail', 'GET_portal_points_records'];
    let agg = {};
    for (const f of portalFaces) agg = merge(agg, surfaces[f]);
    const portalHits = Object.values(agg).reduce((a, b) => a + b.count, 0);
    // HEX32 命中需分域：OSS 对象文件名本身是 32 位十六进制（非密钥），逐条列出路径供 PM 判读
    // 基线 OSS 配置面（G3 硬约束：回显原文＝P1）
    const ossCfg = await L.api('GET', '/resource/oss/config/list?pageNum=1&pageSize=5', { token: T });
    const ossCfgScan = scan(ossCfg.body);
    const echoState = (o) => {
      const keys = ['accessKey', 'secretKey'];
      const res = {};
      (o.rows || []).forEach((row) => {
        res.endpoint = row.endpoint;
        for (const k of keys) {
          const v = row[k];
          res[k] = v === null || v === undefined ? 'ABSENT' : (/^[*x]{3,}$|\*{3,}/.test(String(v)) ? 'MASKED(len=' + String(v).length + ')' : 'RAW(len=' + String(v).length + ')');
        }
      });
      return res;
    };
    L.R('TC-ROSEC-11', portalHits === 0 ? 'PASS' : 'FAIL', JSON.stringify({
      regex: Object.keys(PATTERNS).map(k => k + '=' + PATTERNS[k].source),
      per_surface: surfaces,
      portal_faces_total_hits: portalHits,
      operlog_hits: surfaces['GET_operlog_list'],
      baseline_oss_config: { http: ossCfg.status, code: ossCfg.code, mask_state: echoState(ossCfg.body), hits: ossCfgScan },
      note: 'HEX32 命中若全部落在 OSS 对象名/URL 字段，属文件名哈希而非密钥，判读结论见 per_surface.paths；禁止贴值（QA 红线）',
      readmark: new Date().toISOString(),
    }), EV.slice());
  } catch (e) { L.R('TC-ROSEC-11', 'ERROR', String(e).slice(0, 300), EV.slice()); }

  /* ---------- 夹具 OSS 对象清理（窗末卫生，尽力而为） ---------- */
  try {
    if (uploadedOss.length) {
      const d = await L.api('DELETE', '/resource/oss/' + uploadedOss.join(','), { token: T });
      console.log('oss cleanup', uploadedOss.length, d.code, d.msg);
    }
  } catch (e) { }

  fs.writeFileSync(path.join(L.OUT, 'w2-rosec-api.json'), JSON.stringify(L.results.slice(-7), null, 1));
  console.log('\n==== ROSEC-API SUMMARY ====');
  L.results.slice(-7).forEach(r => console.log(r.status, r.caseId, String(r.detail).slice(0, 220)));
})();
