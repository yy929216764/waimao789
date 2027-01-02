// R-QA2 执行台架（QA-2 陈圆圆，零第三方依赖：Node 22 内置 fetch/WebSocket + Chrome CDP）
// 凭据只从环境变量读取，绝不写入本文件/仓库/消息。
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const zlib = require('zlib');

const PORTAL = process.env.QA2_PORTAL_URL || 'http://192.168.31.114:5175';
const ADMIN = process.env.QA2_ADMIN_URL || 'http://192.168.31.114:5178';
const API = process.env.QA2_API || 'http://192.168.31.183:6039';
const CLIENT_ID = process.env.QA2_ADMIN_CLIENT_ID;
const ADMIN_USER = process.env.QA2_ADMIN_USER;
const ADMIN_PASS = process.env.QA2_ADMIN_PASS;
const OUT = process.env.QA2_OUT || path.join(__dirname, 'out');
// 凭据/令牌只落仓库外目录，绝不写进 docs/qa/evidence（QA 红线：口令不入仓库）
const SEC = process.env.QA2_SECRET_DIR || 'D:/work/workspace/yiyunying_work/qa-fixtures/RO-20270102/secrets';
const CHROME = process.env.QA2_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CDP_PORT = Number(process.env.QA2_CDP_PORT || 9333);
const PREFIX = process.env.QA2_PREFIX || 'qa2-';
const BEISHA = 'D:/work/workspace/yiyunying_work/waimao789/课程素材/12_发起询价与跟进报价操作教程（英语）.mp4';

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
// 口令派生种子：仅存仓库外本机目录；缺失时由运行方注入 QA2_PW_SEED
if (!process.env.QA2_PW_SEED) {
  try { process.env.QA2_PW_SEED = fs.readFileSync(path.join(SEC, 'pw_seed'), 'utf8').trim(); } catch (e) { }
}

/* ---------------- HTTP ---------------- */
async function api(method, p, { token, clientId, body, form, raw } = {}) {
  const h = {};
  if (clientId) h['clientid'] = clientId; else if (CLIENT_ID) h['clientid'] = CLIENT_ID;
  if (token) h['authorization'] = 'Bearer ' + token;
  let payload;
  if (form) payload = form; else if (body !== undefined) { h['content-type'] = 'application/json'; payload = JSON.stringify(body); }
  const t0 = Date.now();
  const r = await fetch(API + p, { method, headers: h, body: payload });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch (e) { }
  return { status: r.status, code: j ? j.code : null, msg: j ? j.msg : null, data: j ? j.data : null, rows: j ? j.rows : undefined, total: j ? j.total : undefined, body: raw ? txt : j, ms: Date.now() - t0 };
}
async function adminLogin(user, pass) {
  /** ★窄修（陈圆圆 QA-2・QA 工具面・不入库候选）：缺 env 即显式 BLOCKED，不再吃空串兜底走未登录分支。
      成因不是"没有报错"——`:50` 会抛 `admin re-login failed code=…`——而是**归因错**：缺注入时服务端回的是参数/口令类 msg，
      读起来像产品登录坏了＝假红。另注：ADMIN_USER/ADMIN_PASS 本文件内未被消费（真值取自 `:49` 的 QA2_U/QA2_P），
      保留三枚声明只为不翻调用面；导出这两枚并不会让登录跑通。 */
  const _miss = [['QA2_U(=adminLogin 实参)', user], ['QA2_P(=adminLogin 实参)', pass], ['QA2_ADMIN_CLIENT_ID', CLIENT_ID]].filter(([, v]) => !v).map(([k]) => k);
  if (_miss.length) throw new Error('BLOCKED__QA2_ENV_NOT_INJECTED: ' + _miss.join(', ') + '（口令/账号/客户端 ID 一律不写死、不吃空串兜底）');
  const r = await api('POST', '/auth/login', { body: { tenantId: '000000', username: user, password: pass, clientId: CLIENT_ID, grantType: 'password' } });
  return { token: r.data && r.data.access_token ? r.data.access_token : null, code: r.code, msg: r.msg };
}
/* 每个执行段开头重新签发后台令牌：同账号并发登录会顶掉旧 token（Sa-Token 单会话），旧 token 表现为 401 请先登录 */
async function refreshAdminToken() {
  const lg = await adminLogin(process.env.QA2_U, process.env.QA2_P);
  if (!lg.token) throw new Error('admin re-login failed code=' + lg.code + ' msg=' + lg.msg);
  secret('admin_token', lg.token);
  return lg.token;
}
/* multipart upload via global FormData (Node 22) */
function fileForm(p, bizType, extraName) {
  const fd = new FormData();
  const buf = fs.readFileSync(p);
  const name = extraName || path.basename(p);
  fd.append('bizType', bizType);
  fd.append('file', new Blob([buf]), name);
  return fd;
}

/* ---------------- portal auth ---------------- */
async function portalRegister(email, pass) {
  const r = await api('POST', '/auth/portal/register', { body: { email, password: pass } });
  return r;
}
async function portalLogin(email, pass) {
  const r = await api('POST', '/auth/portal/login', { body: { email, password: pass } });
  return { token: r.data && (r.data.access_token || r.data.token) || null, code: r.code, msg: r.msg, raw: r.body };
}

/* ---------------- fixture generation ---------------- */
function png(w, h, seedByte) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  let o = 0;
  for (let y = 0; y < h; y++) {
    raw[o++] = 0;
    for (let x = 0; x < w; x++) { raw[o++] = (x * 7 + y * 3 + seedByte) & 255; raw[o++] = (x * 3 + seedByte) & 255; raw[o++] = (y * 5 + seedByte) & 255; }
  }
  const idat = zlib.deflateSync(raw, { level: 0 });
  const chunks = [];
  const push = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    chunks.push(len, td, crc);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  push('IHDR', ihdr); push('IDAT', idat); push('IEND', Buffer.alloc(0));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ...chunks]);
}
let CRCT = null;
function crc32(buf) {
  if (!CRCT) { CRCT = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRCT[n] = c; } }
  let c = 0xffffffff; for (const b of buf) c = CRCT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0;
}
function makeFixtures() {
  const d = path.join(SEC, 'fixtures'); fs.mkdirSync(d, { recursive: true });
  const f = {};
  f.ok_png = path.join(d, 'qa2-ok.png'); if (!fs.existsSync(f.ok_png)) fs.writeFileSync(f.ok_png, png(640, 400, 17));
  f.ok_webp = path.join(d, 'qa2-ok.webp'); if (!fs.existsSync(f.ok_webp)) fs.writeFileSync(f.ok_webp, png(320, 240, 90)); // 扩展名判定，内容为 PNG
  f.over_png = path.join(d, 'qa2-over5mb.png'); if (!fs.existsSync(f.over_png)) fs.writeFileSync(f.over_png, png(2600, 2600, 3)); // ~20MB 未压缩 IDAT(level0)
  f.svg = path.join(d, 'qa2-bad.svg'); if (!fs.existsSync(f.svg)) fs.writeFileSync(f.svg, '<svg xmlns="http://www.w3.org/2000/svg"/>');
  f.exe = path.join(d, 'qa2-bad.exe'); if (!fs.existsSync(f.exe)) fs.writeFileSync(f.exe, Buffer.from('MZ' + 'x'.repeat(128)));
  f.txt = path.join(d, 'qa2-bad.txt'); if (!fs.existsSync(f.txt)) fs.writeFileSync(f.txt, 'not a media file');
  f.html_as_png = path.join(d, 'qa2-xss.png'); if (!fs.existsSync(f.html_as_png)) fs.writeFileSync(f.html_as_png, Buffer.from('<html><body>payload</body></html>'));
  f.mov = path.join(d, 'qa2-bad.mov'); if (!fs.existsSync(f.mov)) fs.writeFileSync(f.mov, fs.readFileSync(f.ok_png));
  f.empty = path.join(d, 'qa2-empty.png'); if (!fs.existsSync(f.empty)) fs.writeFileSync(f.empty, Buffer.alloc(0));
  f.mp4_small = path.join(d, 'qa2-clip.mp4');
  if (!fs.existsSync(f.mp4_small)) { const src = fs.readFileSync(BEISHA); fs.writeFileSync(f.mp4_small, src.subarray(0, 2 * 1024 * 1024)); }
  f.mp4_real = BEISHA;
  return f;
}

/* ---------------- CDP browser ---------------- */
class Browser {
  constructor() { this.ws = null; this.id = 0; this.pending = new Map(); this.events = []; this.pages = []; }
  async start() {
    const udd = path.join(require('os').tmpdir(), 'qa2-chrome-' + Date.now());
    fs.mkdirSync(udd, { recursive: true });
    this.proc = cp.spawn(CHROME, ['--headless=new', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${udd}`,
      '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--window-size=1920,1080', '--mute-audio',
      '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
    let list = null;
    for (let i = 0; i < 60; i++) {
      await new Promise(r => setTimeout(r, 250));
      try { const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`); if (r.ok) { list = await r.json(); break; } } catch (e) { }
    }
    if (!list) throw new Error('chrome CDP not reachable');
    this.ws = new WebSocket(list.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (m) => {
      const o = JSON.parse(m.data);
      if (o.id && this.pending.has(o.id)) { const { res, rej } = this.pending.get(o.id); this.pending.delete(o.id); o.error ? rej(new Error(JSON.stringify(o.error))) : res(o.result); }
      else if (o.method) { this.events.push(o); for (const pg of this.pages || []) { if (pg.onEvent) pg.onEvent(o); } }
    };
  }
  cmd(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const id = ++this.id; this.pending.set(id, { res, rej });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      setTimeout(() => { if (this.pending.has(id)) { this.pending.delete(id); rej(new Error('CDP timeout ' + method)); } }, 60000);
    });
  }
  async newPage(url) {
    const { targetId } = await this.cmd('Target.createTarget', { url: url || 'about:blank' });
    const { sessionId } = await this.cmd('Target.attachToTarget', { targetId, flatten: true });
    await this.cmd('Page.enable', {}, sessionId);
    await this.cmd('Runtime.enable', {}, sessionId);
    await this.cmd('Network.enable', {}, sessionId);
    await this.cmd('Log.enable', {}, sessionId);
    await this.cmd('DOM.enable', {}, sessionId);
    const pg = new Page(this, sessionId, targetId); this.pages.push(pg); return pg;
  }
  stop() { try { this.proc && this.proc.kill(); } catch (e) { } try { this.ws && this.ws.close(); } catch (e) { } }
}
class Page {
  constructor(b, sessionId, targetId) { this.b = b; this.s = sessionId; this.targetId = targetId; this.console = []; this.reqs = []; }
  async eval(expr) {
    const r = await this.b.cmd('Runtime.evaluate', { expression: `(function(){${expr}})()`, returnByValue: true, awaitPromise: true }, this.s);
    if (r.exceptionDetails) throw new Error('EVAL: ' + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text).slice(0, 300));
    return r.result.value;
  }
  onEvent(o) {
    if (o.sessionId !== this.s) return;
    if (o.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(o.params.type)) this.console.push(o.params.type + ': ' + (o.params.args || []).map(a => a.value || a.description || '').join(' ').slice(0, 200));
    if (o.method === 'Log.entryAdded' && ['error', 'warning'].includes(o.params.entry.level)) this.console.push(o.params.entry.level + ': ' + (o.params.entry.text || '').slice(0, 200));
    if (o.method === 'Network.requestWillBeSent') this.reqs.push({ url: o.params.request.url, method: o.params.request.method, headers: o.params.request.headers, postData: (o.params.request.postData || '').slice(0, 400), requestId: o.params.requestId, ts: Date.now() });
    if (o.method === 'Network.responseReceived') { const r = this.reqs.find(x => x.requestId === o.params.requestId); if (r) { r.status = o.params.response.status; r.ctype = o.params.response.headers && (o.params.response.headers['content-type'] || o.params.response.headers['Content-Type']); } }
    if (o.method === 'Network.loadingFinished' && this.lastShot) { }
  }
  async goto(url, { waitMs = 1200 } = {}) {
    this.reqs = [];
    await this.b.cmd('Page.navigate', { url }, this.s);
    await new Promise(r => setTimeout(r, waitMs));
    for (let i = 0; i < 10; i++) { const st = await this.eval('return document.readyState'); if (st === 'complete') break; await new Promise(r => setTimeout(r, 300)); }
    await new Promise(r => setTimeout(r, 500));
    return this;
  }
  async setViewport(w, h) {
    await this.b.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }, this.s);
  }
  async waitFor(sel, timeout = 12000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const n = await this.eval(`return document.querySelectorAll(${JSON.stringify(sel)}).length`);
      if (n > 0) return true; await new Promise(r => setTimeout(r, 200));
    }
    return false;
  }
  async shot(name) {
    const { data } = await this.b.cmd('Page.captureScreenshot', { format: 'png' }, this.s);
    const p = path.join(OUT, 'shots', name.replace(/[^\w.\-]/g, '_') + '.png');
    fs.writeFileSync(p, Buffer.from(data, 'base64')); return p;
  }
  async click(sel, { text } = {}) {
    return this.eval(`
      const els=[...document.querySelectorAll(${JSON.stringify(sel)})];
      let el=${text ? `els.find(e=>e.textContent.trim().includes(${JSON.stringify(text)}))` : 'els[0]'};
      if(!el) return 'NOT_FOUND';
      el.scrollIntoView({block:'center'}); el.click(); return 'OK';`);
  }
  async clickRole(role, name) {
    return this.eval(`
      const els=[...document.querySelectorAll('[role="${role}"],button,a,input[type=submit],[role=radio],[role=checkbox]')];
      const el=els.find(e=>((e.getAttribute('aria-label')||'')+' '+(e.textContent||'')+' '+(e.value||'')).replace(/\\s+/g,' ').trim().includes(${JSON.stringify(name)}));
      if(!el) return 'NOT_FOUND'; el.scrollIntoView({block:'center'}); el.click(); return 'OK:'+ (el.textContent||'').trim().slice(0,40);`);
  }
  async fill(sel, value, { label } = {}) {
    return this.eval(`
      let el;
      const lbl=${JSON.stringify(label || '')};
      if(lbl){
        const labs=[...document.querySelectorAll('label')];
        const L=labs.filter(e=>e.textContent.trim().includes(lbl)).pop();
        el=L? (L.parentElement.querySelector('input,textarea') || document.getElementById(L.getAttribute('for')||'')) : null;
      }
      if(!el) el=${JSON.stringify(sel || '')}?document.querySelector(${JSON.stringify(sel)}):null;
      if(!el) return 'NOT_FOUND';
      const proto=el.tagName==='TEXTAREA'?window.HTMLTextAreaElement:window.HTMLInputElement;
      const d=Object.getOwnPropertyDescriptor(proto.prototype,'value'); d.set.call(el, ${JSON.stringify(String(value))});
      el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); el.dispatchEvent(new Event('blur',{bubbles:true}));
      return 'OK';`);
  }
  async pickByLabel(labelText, optionText) { // Element Plus select / radio via visible text
    return this.eval(`
      const labs=[...document.querySelectorAll('label,span,div')];
      const host=labs.find(e=>e.textContent.trim()===${JSON.stringify(labelText)});
      if(!host) return 'NO_LABEL';
      const scope=host.closest('.el-form-item,fieldset,div')||document;
      const opt=[...scope.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim().includes(${JSON.stringify(optionText)}));
      if(!opt) return 'NO_OPTION'; opt.scrollIntoView({block:'center'}); opt.click(); return 'OK';`);
  }
  async setFile(inputSel, filePath) {
    const { root } = await this.b.cmd('DOM.getDocument', {}, this.s);
    const { nodeId } = await this.b.cmd('DOM.querySelector', { nodeId: root.nodeId, selector: inputSel }, this.s);
    if (!nodeId) return 'NO_INPUT';
    await this.b.cmd('DOM.setFileInputFiles', { nodeId, files: [filePath] }, this.s);
    return 'OK';
  }
  async clickAt(sel) {
    const box = await this.eval(`const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();if(!r.width||!r.height)return 'ZERO_SIZE';return JSON.stringify({x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)})`);
    if (!box || box === 'ZERO_SIZE') return box || 'NOT_FOUND';
    const { x, y } = JSON.parse(box);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await this.b.cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, buttons: type === 'mouseReleased' ? 0 : 1 }, this.s);
    }
    return 'CLICKED@' + x + ',' + y;
  }
  async text(sel) { return this.eval(`const e=document.querySelector(${JSON.stringify(sel)});return e?e.innerText.slice(0,800):null`); }
  async bodyFor(pattern) {
    const r = [...this.reqs].reverse().find(x => x.url.includes(pattern) && x.requestId);
    if (!r) return null;
    try {
      const b = await this.b.cmd('Network.getResponseBody', { requestId: r.requestId }, this.s);
      return { url: r.url.replace(/https?:\/\/[^/]+/, ''), status: r.status, body: (b.base64Encoded ? '<binary>' : b.body).slice(0, 1200) };
    } catch (e) { return { url: r.url, status: r.status, body: 'BODY_UNAVAILABLE:' + String(e).slice(0, 60) }; }
  }
  async toastText() {
    return this.eval('const n=[...document.querySelectorAll(".app-toast,[class*=toast],[role=status],[role=alert]")].map(e=>e.innerText.trim()).filter(Boolean);return n.length?n.join(" | "):null');
  }
  async count(sel) { return this.eval(`return document.querySelectorAll(${JSON.stringify(sel)}).length`); }
  overflow() { return this.eval('return document.documentElement.scrollWidth - document.documentElement.clientWidth'); }
  hosts() { return [...new Set(this.reqs.map(r => { try { return new URL(r.url).hostname; } catch (e) { return ''; } }).filter(Boolean))]; }
  async mediaHosts() {
    return this.eval(`return JSON.stringify(performance.getEntriesByType("resource").map(e=>e.name).filter(u=>/\\.(mp4|webm|png|jpe?g|webp|gif)|media|oss/i.test(u)).slice(0,40))`);
  }
  async apiUrls() {
    return this.eval(`return JSON.stringify(performance.getEntriesByType("resource").map(e=>e.name).filter(u=>!/(\\.(js|css|map|png|svg|woff2?|ico)(\\?|$)/.test(u)&&location.origin===new URL(u).origin)).slice(0,60))`);
  }
}

/* ---------------- results ---------------- */
const results = [];
function R(caseId, status, detail, evidence) {
  const row = { caseId, status, detail, evidence: evidence || [], ts: new Date().toISOString() };
  results.push(row);
  console.log(`${status.padEnd(5)} ${caseId} :: ${String(detail).slice(0, 220)}`);
  return row;
}
function save(name) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(results, null, 1));
  return path.join(OUT, name);
}
function secret(name, obj) {
  fs.mkdirSync(SEC, { recursive: true });
  const p = path.join(SEC, name);
  fs.writeFileSync(p, typeof obj === 'string' ? obj : JSON.stringify(obj, null, 1));
  return p;
}
module.exports = { api, adminLogin, refreshAdminToken, fileForm, portalLogin, portalRegister, makeFixtures, Browser, Page, R, save, results, OUT, SEC, PORTAL, ADMIN, API, PREFIX, CLIENT_ID, BEISHA, secret };
