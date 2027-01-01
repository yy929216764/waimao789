// HTTP 与 SSE 访问层：Node 18+ 原生 fetch，无第三方依赖。
'use strict';
const { cfg, redact } = require('./config');

class ApiError extends Error {
  constructor(msg) { super(msg); this.name = 'ApiError'; }
}

async function call(method, path, opts = {}) {
  const h = Object.assign({ Accept: 'application/json' }, opts.headers || {});
  if (opts.token) h.Authorization = `Bearer ${opts.token}`;
  if (opts.clientid) h.clientid = opts.clientid;
  let body;
  if (opts.body !== undefined) {
    h['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), opts.timeoutMs || cfg.timeoutMs);
  let res;
  try {
    res = await fetch(cfg.baseUrl + path, { method, headers: h, body, signal: ac.signal, redirect: 'manual' });
  } catch (e) {
    throw new ApiError(`${method} ${path} 网络失败: ${redact(e.message)}`);
  } finally {
    clearTimeout(timer);
  }
  const ct = res.headers.get('content-type') || '';
  const text = await res.text();
  let r = null;
  if (ct.includes('json')) { try { r = JSON.parse(text); } catch { /* 保留 text */ } }
  return { http: res.status, ct, text, r, redacted: redact(text).slice(0, 600) };
}

const get = (p, o = {}) => call('GET', p, o);
const post = (p, body, o = {}) => call('POST', p, Object.assign({ body }, o));
const put = (p, body, o = {}) => call('PUT', p, Object.assign({ body }, o));
const del = (p, o = {}) => call('DELETE', p, o);

function tryParse(s) { try { return JSON.parse(s); } catch { return s; } }

/**
 * SSE 消费（契约 02 §5.2）：fetch + ReadableStream。
 * 返回 { kind:'sse', events:[{event,data}], keepalives } 或 { kind:'json', r }（前置校验失败走普通 JSON R）。
 */
async function sse(path, body, opts = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), opts.timeoutMs || cfg.sseTimeoutMs);
  try {
    const res = await fetch(cfg.baseUrl + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${opts.token}`,
      },
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    const ct = res.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      const r = await res.json().catch(() => null);
      return { kind: 'json', http: res.status, r };
    }
    if (!ct.includes('text/event-stream')) {
      return { kind: 'other', http: res.status, text: await res.text() };
    }
    const out = await readSse(res, opts.onEvent);
    return sseResult(res, ct, out);
  } finally {
    clearTimeout(timer);
  }
}

/** SSE 帧解析（`sse` 与 `sseLive` 共用，避免两条通路对同一协议的读法不一致） */
async function readSse(res, onEvent) {
  const events = [];
  let keepalives = 0;
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let evt = null;
  let data = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).replace(/\r$/, '');
      buf = buf.slice(idx + 1);
      if (line === '') {
        if (evt && data !== null) {
          const e = { event: evt, data: tryParse(data) };
          events.push(e);
          if (onEvent) {
            try { onEvent(e); } catch { /* 回调不得影响读流 */ }
          }
        }
        evt = null;
        data = null;
      } else if (line.startsWith(':')) {
        keepalives += 1;
      } else if (line.startsWith('event:')) {
        evt = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        data = (data === null ? '' : data) + line.slice(5).trim();
      }
    }
  }
  return { events, keepalives };
}

function sseResult(res, ct, out) {
  return {
    kind: 'sse',
    http: res.status,
    headers: { ct, cacheControl: res.headers.get('cache-control'), xacc: res.headers.get('x-accel-buffering') },
    events: out.events,
    keepalives: out.keepalives,
  };
}

/**
 * 增量版 SSE：`onEvent` 在每帧到达时回调，用于「生成中」窗口内的动作（取消 / 断线续传取证）。
 * 契约里 §5.5 只有按 id 查询、**没有列表接口**，所以拿 `meta.invocationId` 只能靠增量读流——
 * 这正是 INV-07 第二枪与 INV-09 的前置。返回 `{ started, abort }`：`started` 解析为与 `sse()` 同构的结果。
 */
function sseLive(path, body, opts = {}) {
  const ac = new AbortController();
  let timer = null;
  const started = (async () => {
    try {
      const res = await fetch(cfg.baseUrl + path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
          Authorization: `Bearer ${opts.token}`,
        },
        body: JSON.stringify(body),
        signal: ac.signal,
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const r = await res.json().catch(() => null);
        return { kind: 'json', http: res.status, r };
      }
      if (!ct.includes('text/event-stream')) {
        return { kind: 'other', http: res.status, text: await res.text() };
      }
      timer = setTimeout(() => ac.abort(), opts.timeoutMs || cfg.sseTimeoutMs);
      const out = await readSse(res, opts.onEvent);
      return sseResult(res, ct, out);
    } catch (e) {
      return { kind: 'aborted', error: String(e && e.name || e) };
    } finally {
      if (timer) clearTimeout(timer);
    }
  })();
  return { started, abort: () => ac.abort() };
}

/** 端点缺失识别：基线对未实现路由返回 HTTP 200 + R.code=404「请求地址不存在」；此时用例应记 BLOCKED 而非 FAIL */
function endpointMissing(res) {
  if (!res) return false;
  if (res.http === 404 && !res.r) return true;
  if (res.http === 404 && res.r) return true;
  if (res.r && res.r.code === 404 && /请求地址不存在|No handler|not found/i.test(res.r.msg || '')) return true;
  return false;
}

module.exports = { call, get, post, put, del, sse, sseLive, endpointMissing, ApiError };
