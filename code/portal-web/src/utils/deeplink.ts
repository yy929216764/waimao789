/**
 * 深链 query 取值校验（DEF-DEEPLINK-STAGE-SILENT-EMPTY，P2，PM seq=683 修法 A）
 *
 * 症状（下列三面皆为**症状面**，不等于本模块的修面——修面见末段「射程」）：`/items?stage=`／`/navs?cat=`／`/contents?ch=` 这类深链把 query 原样当状态用，
 * 值一旦不在当前选项清单里（旧链接、手改、外部站点过期），chip／tab 组会停在「整组无选中」，
 * 同时该值仍被拼进列表请求 ⇒ 空结果页不指认是哪一条条件失效。恒等式「aria-current=true 枚数
 * ≡ .active 枚数」以 `0 ≡ 0` 通过，因此 a11y 断言结构上测不出它。
 *
 * 兜底方向：非法值回退该组的默认枚（无值＝「全部」；`sort` 的默认枚是 `popular`）。
 * 不夹紧的条件：**选项清单尚未就绪**（异步取数中或取数失败被置空）。此时无法判定合法性，
 * 夹紧会把合法深链在首屏误判为非法并静默改写——正是要避免的空转。
 * 射程（勿以本文件注释当件面锚；以 `git grep -n "utils/deeplink" code/portal-web/src` 的当窗命中为准）：
 * 已接＝`ItemsView.vue` 的 `stage`／`form`／`prio`／`cat`／`cost`／`fmt`／`sort` ＋ `ContentsView.vue` 的 `ch`；
 * **未接＝`NavsView.vue` 的 `cat`**（该文件不 import 本模块）——同症状另案挂账，勿据本文件推定它已修。
 */

/** `codes` 为该组当前可选值；空数组代表清单未就绪或该组无选项，此时原样返回。 */
export function pickCode(raw: string, codes: readonly string[], fallback = ''): string {
  if (!raw || codes.length === 0) return raw
  return codes.includes(raw) ? raw : fallback
}
