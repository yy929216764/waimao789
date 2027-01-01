import type { Page, Request, Response, BrowserContext } from '@playwright/test';

/**
 * 出参形态口径（QA-1 赵飞燕 记，依据 docs/contracts/02 §1.1 与 PM docs/07 V3.34 ⑤、V3.46 ⑤）：
 * 1) `TableDataInfo`（列表类接口）的 **`rows` / `total` 在响应体顶层**，不在 `data` 下——
 *    写成 `body.data.rows` 恒得 undefined，会误判成「后端返回空列表」。QA-2 首轮那笔
 *    `/portal/public/agents?pageNum=1&pageSize=50` 「rows=0」即此读数路径问题，实测两包均 `total=24` 且 rows 非空，
 *    已结案为读数口径而非产品缺陷（V3.46 ⑤.1）。请用下方 `tableOf()` 取数。
 * 2) 单对象类接口才走 `R<T>` 的 `data`。
 * 3) `null` 字段被 NON_NULL 序列化省略 → 一律「存在即等值、缺省按 null」，禁止断言键必须存在。
 */
export interface TableInfo<T = Record<string, unknown>> {
  total: number;
  rows: T[];
  code?: number;
  msg?: string;
}

/** 按顶层口径安全读取 TableDataInfo（同时容忍极少数把 rows 放 data 下的基线接口） */
export function tableOf<T = Record<string, unknown>>(body: unknown): TableInfo<T> {
  const b = (body ?? {}) as Record<string, any>;
  const src = Array.isArray(b.rows) ? b : (b.data ?? {});
  const rows = Array.isArray(src.rows) ? (src.rows as T[]) : [];
  return { total: Number(src.total ?? rows.length) || 0, rows, code: b.code, msg: b.msg };
}

export interface SseFrame {
  event: string;
  data: unknown;
}

/** 解析 SSE 文本为帧数组（event:/data: 对，忽略 `:` keepalive 注释行，02 契约 §5.2） */
export function parseSse(raw: string): SseFrame[] {
  const frames: SseFrame[] = [];
  let evt = 'message';
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith(':')) continue;
    if (line.startsWith('event:')) evt = line.slice(6).trim();
    else if (line.startsWith('data:')) {
      const body = line.slice(5).trim();
      if (body) frames.push({ event: evt, data: JSON.parse(body) });
      evt = 'message';
    }
  }
  return frames;
}

/** 记录页面全部请求 URL（供断言令牌不进 URL / 无外部域请求） */
export function recordRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  return urls;
}

/** 捕获下一次 invoke 调用：请求头 + SSE/JSON 响应体（事件式，collect 在流结束后 resolve） */
export function captureInvoke(page: Page, agentId: string) {
  let resolveReq!: (r: Request) => void;
  const reqSeen = new Promise<Request>((res) => { resolveReq = res; });
  const handler = (r: Request) => {
    if (r.method() === 'POST' && r.url().includes('/portal/tool/invoke')) {
      page.off('request', handler);
      resolveReq(r);
    }
  };
  page.on('request', handler);
  return {
    async collect(timeout = 150_000): Promise<{
      request: Request;
      contentType: string;
      frames: SseFrame[];
      json?: unknown;
    }> {
      const request = await Promise.race([
        reqSeen,
        new Promise<never>((_, rej) => setTimeout(() => { page.off('request', handler); rej(new Error('invoke request not seen; 检查提交是否触发')); }, timeout)),
      ]);
      const resp: Response | null = await request.response();
      const contentType = resp?.headers()['content-type'] ?? '';
      if (contentType.includes('text/event-stream')) {
        const body = resp ? await resp.text().catch(() => '') : '';
        return { request, contentType, frames: parseSse(body) };
      }
      const json = await resp?.json().catch(() => undefined);
      return { request, contentType, frames: [], json };
    },
    agentId,
  };
}

/** 注入接口失败（区块级 X 态/单组 failed 用） */
export async function routeFail(page: Page, glob: string, status = 500, times = Infinity) {
  let n = 0;
  await page.route(glob, async (route) => {
    if (n++ < times) return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ code: status, msg: '注入失败', data: null }) });
    route.fallback();
  });
}

/** 注入延迟（骨架/加载态窗口用），ms */
export async function routeDelay(page: Page, glob: string, ms: number) {
  await page.route(glob, async (route) => {
    await new Promise((r) => setTimeout(r, ms));
    route.fallback();
  });
}

export async function setOffline(context: BrowserContext, offline: boolean) {
  await context.setOffline(offline);
}
