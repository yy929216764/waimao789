import { defineStore } from 'pinia'
import { ref } from 'vue'

import { ApiError } from '@/api/http'
import { cancelInvocation, fetchInvocation, invokeAgent } from '@/api/tool'
import type { AgentDetail, InvocationDetail, SseMetaEvent } from '@/api/types'
import { useAuthStore } from '@/stores/auth'

export type InvokePhase = 'idle' | 'connecting' | 'generating' | 'done' | 'error'

/**
 * 调用会话 Store（契约 §5）：
 * SSE 消费放在应用级 Store，从 /item/:slug 跳转 /result/:id 后流不中断；
 * 无活跃流时结果页以 GET /portal/tool/invocations/{id} 兜底 + 轮询（§5.5）。
 * requestNo 口径：一次调用尝试一个值，拿到终态前重试沿用同值；终态失败后重试须换新值（§5.4）。
 */
export const useInvokeStore = defineStore('invoke', () => {
  const phase = ref<InvokePhase>('idle')
  const invocationId = ref('')
  const requestNo = ref('')
  const agentId = ref('')
  const agentSlug = ref('')
  const agentName = ref('')
  const outputFormat = ref<'0' | '1'>('0')
  const inputValues = ref<Record<string, string>>({})
  const createTime = ref('')
  const content = ref('')
  const costPoints = ref(0)
  const costQuota = ref(0)
  const durationMs = ref(0)
  const finishTime = ref('')
  const replayed = ref(false)
  const errorMsg = ref('')
  const refunded = ref(false)
  /** 是否有本地 SSE 流正在消费（false 时结果页走 GET 轮询兜底） */
  const streaming = ref(false)

  let controller: AbortController | null = null
  let metaReceived = false

  function reset(): void {
    controller?.abort()
    controller = null
    metaReceived = false
    streaming.value = false
    phase.value = 'idle'
    invocationId.value = ''
    requestNo.value = ''
    agentId.value = ''
    agentSlug.value = ''
    agentName.value = ''
    outputFormat.value = '0'
    inputValues.value = {}
    createTime.value = ''
    content.value = ''
    costPoints.value = 0
    costQuota.value = 0
    durationMs.value = 0
    finishTime.value = ''
    replayed.value = false
    errorMsg.value = ''
    refunded.value = false
  }

  function deductPoints(points: number): void {
    if (points <= 0) return
    const auth = useAuthStore()
    if (auth.user) {
      auth.updateUser({ points: Math.max(0, auth.user.points - points) })
    }
  }

  /**
   * 发起调用。meta 前的前置校验失败（普通 JSON R）以 ApiError 抛给调用方就地处理；
   * meta 后的流中断在本 Store 落错误态（结果以调用记录为准）。
   */
  async function start(
    agent: Pick<AgentDetail, 'id' | 'slug' | 'agentName' | 'outputFormat'>,
    inputs: Record<string, string>,
    no: string,
    onMeta?: (event: SseMetaEvent) => void,
  ): Promise<void> {
    reset()
    agentId.value = agent.id
    agentSlug.value = agent.slug
    agentName.value = agent.agentName
    outputFormat.value = agent.outputFormat
    inputValues.value = { ...inputs }
    requestNo.value = no
    phase.value = 'connecting'
    streaming.value = true
    controller = new AbortController()

    try {
      await invokeAgent(
        { agentId: agent.id, requestNo: no, inputs },
        {
          onMeta: (event) => {
            metaReceived = true
            invocationId.value = event.invocationId
            outputFormat.value = event.outputFormat
            createTime.value = event.createTime
            phase.value = 'generating'
            onMeta?.(event)
          },
          onContent: (event) => {
            // 按 delta 顺序拼接，兼容一期一次性全文与后续流式（契约 §5.2）
            content.value += event.delta
          },
          onDone: (event) => {
            phase.value = 'done'
            costPoints.value = event.costPoints
            costQuota.value = event.costQuota
            durationMs.value = event.durationMs
            finishTime.value = event.finishTime
            replayed.value = event.replayed
            deductPoints(event.costPoints)
          },
          onError: (event) => {
            phase.value = 'error'
            errorMsg.value = event.msg
            refunded.value = event.refunded
            costPoints.value = event.costPoints
            costQuota.value = event.costQuota
            if (!event.refunded) deductPoints(event.costPoints)
          },
        },
        controller.signal,
      )
      if (phase.value === 'connecting' || phase.value === 'generating') {
        phase.value = 'error'
        errorMsg.value = '连接中断，结果以调用记录为准'
      }
    } catch (error) {
      if (!metaReceived) {
        reset()
        if (error instanceof ApiError && error.kind === 'unauthorized') {
          useAuthStore().onUnauthorized()
        }
        throw error
      }
      phase.value = 'error'
      errorMsg.value = error instanceof ApiError ? error.message : '连接中断，结果以调用记录为准'
    } finally {
      streaming.value = false
      controller = null
    }
  }

  /** GET 兜底：把调用记录映射进会话态（刷新 / 重连 / 直接访问结果页） */
  function adopt(detail: InvocationDetail): void {
    invocationId.value = detail.id
    requestNo.value = detail.requestNo
    agentId.value = detail.agentId
    agentSlug.value = detail.agentSlug
    agentName.value = detail.agentName
    outputFormat.value = detail.outputFormat
    inputValues.value = detail.inputValues ?? {}
    createTime.value = detail.createTime
    costPoints.value = detail.costPoints
    costQuota.value = detail.costQuota
    durationMs.value = detail.durationMs
    finishTime.value = detail.finishTime ?? ''
    replayed.value = false
    refunded.value = detail.refundFlag
    if (detail.status === '0') {
      phase.value = 'generating'
    } else if (detail.status === '1') {
      phase.value = 'done'
      content.value = detail.resultContent ?? ''
      errorMsg.value = ''
    } else {
      phase.value = 'error'
      errorMsg.value = detail.failReason ?? '模型调用失败，本次消耗已退回'
      content.value = ''
    }
  }

  async function refresh(id: string): Promise<void> {
    const detail = await fetchInvocation(id)
    // 本地流仍在消费时不覆盖（SSE 为准，GET 只作兜底）
    if (streaming.value && invocationId.value === id) return
    adopt(detail)
  }

  /** 取消生成中调用（仅 status=0，契约 §5.6）；终态经 SSE error 事件或 GET 兜底落地 */
  async function cancel(): Promise<void> {
    if (!invocationId.value) return
    await cancelInvocation(invocationId.value)
    if (!streaming.value) await refresh(invocationId.value)
  }

  return {
    phase,
    invocationId,
    requestNo,
    agentId,
    agentSlug,
    agentName,
    outputFormat,
    inputValues,
    createTime,
    content,
    costPoints,
    costQuota,
    durationMs,
    finishTime,
    replayed,
    errorMsg,
    refunded,
    streaming,
    start,
    adopt,
    refresh,
    cancel,
    reset,
  }
})