import { useCookie, useRuntimeConfig, navigateTo, useLocalePath } from '#imports'
import type { ApiResult } from '~/types'

const XOR_KEY = 'JOSP-choosePhd-2026-net-tab-obfuscation-v1'

function xorDecode(base64: string): string {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
  const keyBytes = new TextEncoder().encode(XOR_KEY)
  const decoded = new Uint8Array(bytes.length)
  for (let i = 0; i < bytes.length; i++) {
    decoded[i] = bytes[i]! ^ keyBytes[i % keyBytes.length]!
  }
  return new TextDecoder().decode(decoded)
}

/**
 * 跨域响应不会暴露自定义 X-Obfuscated / Retry-After 头（后端未配置 exposedHeaders），
 * 因此除了读取头，还要按正文形态识别并兼容 XOR+Base64 混淆负载。
 */
function parsePayload(raw: string): ApiResult {
  const text = raw.trim()
  if (text.startsWith('{') || text.startsWith('[')) {
    return JSON.parse(text) as ApiResult
  }
  return JSON.parse(xorDecode(text)) as ApiResult
}

interface FailureInfo {
  status: number
  retryAfter: number
  message: string
}

export class ApiRequestError extends Error {
  status: number
  retryAfter: number

  constructor(info: FailureInfo) {
    super(info.message || 'API error')
    this.name = 'ApiRequestError'
    this.status = info.status
    this.retryAfter = info.retryAfter
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// RateLimitFilter applies 30 req/min to every /sources and /universities URL (including detail endpoints).
// Share a pacing queue per runtime context so bursts are spaced before they reach the backend bucket.
const LIST_WINDOW_MS = 55_000
const SHORT_CACHE_MS = 3_000

interface ApiRuntimeState {
  timestamps: number[]
  queue: Promise<void>
  inflight: Map<string, Promise<unknown>>
  values: Map<string, { expires: number; data: unknown }>
}

function getRuntimeState(): ApiRuntimeState {
  const g = globalThis as typeof globalThis & { __choosephdApiRuntime?: ApiRuntimeState }
  if (!g.__choosephdApiRuntime) {
    g.__choosephdApiRuntime = {
      timestamps: [],
      queue: Promise.resolve(),
      inflight: new Map(),
      values: new Map(),
    }
  }
  return g.__choosephdApiRuntime
}

function isListUrl(path: string) {
  return ['/universities', '/sources', '/rankings', '/compare', '/trends'].some((p) => path.startsWith(p))
}

// Detail, year and paged-entry payloads can be reused briefly for instant back/forward and pagination.
// Pure collection endpoints stay on a short TTL so filter/search changes always fetch fresh data.
function cacheTtlFor(path: string): number {
  if (/^\/sources\/\d+(\/(years|entries))?$/.test(path)) return 60_000
  if (/^\/universities\/[^/]+(\/rankings)?$/.test(path) && !path.endsWith('/countries')) return 60_000
  return SHORT_CACHE_MS
}

function acquireListSlot(limit: number): Promise<void> {
  const state = getRuntimeState()
  const run = state.queue.then(async () => {
    let now = Date.now()
    while (state.timestamps.length && state.timestamps[0]! < now - LIST_WINDOW_MS) state.timestamps.shift()
    if (state.timestamps.length >= limit) {
      const waitMs = Math.max(0, (state.timestamps[0] as number) + LIST_WINDOW_MS - now) + 120
      if (waitMs > 0) await sleep(waitMs)
      now = Date.now()
      while (state.timestamps.length && state.timestamps[0]! < now - LIST_WINDOW_MS) state.timestamps.shift()
    }
    state.timestamps.push(Date.now())
  })
  state.queue = run.then(() => undefined, () => undefined)
  return run
}

/**
 * 通用 API 调用。
 * - 自动识别普通 JSON 或 XOR+Base64 混淆响应（兼容 CORS 未暴露自定义头的场景）。
 * - 对每分钟桶触发的短时 429 做有上限的自动重试；每日额度耗尽才弹出升级提示。
 */
export function useApi() {
  const config = useRuntimeConfig()
  const localePath = useLocalePath()
  const toast = useToast()
  const token = useCookie<string | null>('choosephd_token', { default: () => null })

  const notifyDailyLimit = () => {
    toast.add({
      title: '今日使用额度已用完',
      description: '升级标准版或高级版解锁更高额度、每页更多条数与更高日限额。',
      color: 'warning',
      duration: 8000,
      actions: [{
        label: '查看升级方案',
        onClick: async () => { await navigateTo(localePath('/pricing')) },
      }],
    })
  }

  return async function $api<T>(url: string, options: Record<string, unknown> = {}): Promise<T> {
    const method = String(options.method || 'GET').toUpperCase()
    const maxAttempts = method === 'GET' ? 3 : 1
    // Backend IP list bucket is 30 req/min; stay below it while avoiding multi-click stalls.
    const listLimit = 24
    const baseURL = config.public.apiBase as string
    let cleanUrl = url
    if (url.startsWith(baseURL)) {
      cleanUrl = url.slice(baseURL.length)
    } else {
      const basePath = new URL(baseURL).pathname.replace(/\/$/, '')
      if (url.startsWith(basePath)) cleanUrl = url.slice(basePath.length) || '/'
    }

    const execute = async (): Promise<T> => {
      const headers: Record<string, string> = { ...((options.headers as Record<string, string> | undefined) || {}) }
      if (token.value) headers.Authorization = `Bearer ${token.value}`

      let failure: FailureInfo | null = null

      if (method === 'GET' && isListUrl(cleanUrl)) await acquireListSlot(listLimit)

      let raw: string
      try {
        raw = await $fetch<string>(cleanUrl, {
          baseURL,
          ...options,
          headers,
          responseType: 'text',
          onResponseError(ctx) {
            const status = ctx.response?.status || 0
            const headerRetry = Number(ctx.response?.headers.get('Retry-After') || 0)
            const body = ctx.response?._data
            let parsed: { code?: number; message?: string } | null = null
            try {
              if (typeof body === 'string' && body.trim()) parsed = parsePayload(body)
              else if (body && typeof body === 'object') parsed = body as { code?: number; message?: string }
            } catch { /* non-JSON error body */ }

            const message = parsed?.message || ''
            const bodyRetry = Number(message.match(/retry after (\d+)s/i)?.[1] || 0)
            const retryAfter = headerRetry || bodyRetry || (status === 429 ? 2 : 0)
            failure = { status, retryAfter, message }
          },
        })
      } catch (err) {
        if (failure) {
          const info = failure as FailureInfo
          const isDailyLimit = info.retryAfter >= 3600 || /已用完|已达上限|次数已达|上限\(/.test(info.message)
          if (info.status === 429 && isDailyLimit) notifyDailyLimit()
          throw new ApiRequestError(info)
        }
        throw err
      }

      if (!raw || raw.trim().length === 0) return undefined as unknown as T

      const parsed: ApiResult<T> = parsePayload(raw) as ApiResult<T>
      if (parsed.code !== 0) {
        if (parsed.code === 429) {
          const retryAfter = Number(String(parsed.message || '').match(/retry after (\d+)s/i)?.[1] || 3600)
          if (retryAfter >= 3600) notifyDailyLimit()
          throw new ApiRequestError({ status: 429, retryAfter, message: parsed.message })
        }
        throw new Error(parsed.message || 'API error')
      }
      return parsed.data as T
    }

    const runWithRetry = async (): Promise<T> => {
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          return await execute()
        } catch (err) {
          const apiErr = err as ApiRequestError
          const transient429 = apiErr?.status === 429 && apiErr.retryAfter < 3600
          if (!transient429 || attempt >= maxAttempts) throw err
          await sleep(Math.min(6, Math.max(1, apiErr.retryAfter)) * 1000 + 350 + Math.floor(Math.random() * 500))
        }
      }
      throw new Error('Request failed')
    }

    const pathOnly = cleanUrl.split('?')[0] || cleanUrl
    if (method !== 'GET' || !isListUrl(pathOnly)) return runWithRetry()

    const state = getRuntimeState()
    const cacheKey = `${cleanUrl}:${JSON.stringify(options.query || {})}:${token.value || 'anon'}`
    const cached = state.values.get(cacheKey)
    if (cached && cached.expires > Date.now()) return cached.data as T

    const pending = state.inflight.get(cacheKey)
    if (pending) return pending as Promise<T>

    const task: Promise<T> = runWithRetry()
      .then((data) => {
        if (state.values.size > 200) {
          const now = Date.now()
          for (const [k, v] of state.values) if (v.expires < now) state.values.delete(k)
        }
        state.values.set(cacheKey, { expires: Date.now() + cacheTtlFor(pathOnly), data })
        return data
      })
      .finally(() => {
        state.inflight.delete(cacheKey)
      })

    state.inflight.set(cacheKey, task)
    return task
  }
}
