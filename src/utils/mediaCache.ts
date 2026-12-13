import { fetchServerAttachmentBlob, normalizeFileUrl } from '../api/http'
import { transactMediaCache } from './mediaCacheDb'

export const MEDIA_CACHE_NAME = 'paperphone-media-v3'
type Transfer = { task: Promise<Blob>; controller: AbortController; readers: number }
const pending = new Map<string, Transfer>()

function mediaUrl(raw: string) {
  const url = new URL(normalizeFileUrl(raw), window.location.href || window.location.origin)
  url.hash = ''
  return url
}

function mediaCacheKey(url: URL): string {
  const key = new URL(url)
  let account = 'anonymous'
  try { account = JSON.parse(localStorage.getItem('user') || 'null')?.id || account } catch { /* Invalid stored profile. */ }
  key.searchParams.append('__pp_account', account)
  key.searchParams.append('__pp_server', localStorage.getItem('serverUrl') || import.meta.env.VITE_API_URL || '')
  return key.href
}

export async function clearMediaCache(): Promise<void> {
  for (const transfer of pending.values()) transfer.controller.abort()
  pending.clear()
  await Promise.all([
    transactMediaCache('readwrite', store => store.clear()).catch(() => {}),
    window.location.protocol !== 'file:' ? globalThis.caches?.delete(MEDIA_CACHE_NAME) : undefined,
  ])
}

async function subscribe(id: string, transfer: Transfer, signal?: AbortSignal) {
  transfer.readers++
  let cancel: (() => void) | undefined
  try {
    if (!signal) return await transfer.task
    const cancelled = new Promise<never>((_, reject) => {
      cancel = () => reject(new DOMException('Media transfer cancelled', 'AbortError'))
      signal.addEventListener('abort', cancel, { once: true })
    })
    return await Promise.race([transfer.task, cancelled])
  } finally {
    if (cancel) signal?.removeEventListener('abort', cancel)
    if (--transfer.readers === 0 && pending.get(id) === transfer) {
      pending.delete(id)
      transfer.controller.abort()
    }
  }
}

async function loadMedia(url: URL, id: string, signal: AbortSignal): Promise<Blob> {
  let cache: Cache | undefined
  try {
    if (window.location.protocol !== 'file:') {
      cache = await globalThis.caches?.open(MEDIA_CACHE_NAME)
      const cached = await cache?.match(new Request(id))
      if (cached) return cached.blob()
    }
  } catch { /* Storage unavailable. */ }
  const stored = await transactMediaCache<Blob>(
    'readonly', store => store.get(id),
  ).catch(() => undefined)
  if (stored) return stored

  signal.throwIfAborted()
  if (mediaCacheKey(url) !== id) throw new Error('Media account changed')
  const locationUrl = window.location.href || window.location.origin
  const base = new URL(localStorage.getItem('serverUrl') || import.meta.env.VITE_API_URL || locationUrl, locationUrl)
  const blob = base.origin === url.origin && url.pathname.startsWith('/api/files/')
    ? await fetchServerAttachmentBlob(url, signal)
    : await fetch(url.href, { signal }).then(response => {
      if (!response.ok) throw new Error(`Media download failed: ${response.status}`)
      return response.blob()
    })
  signal.throwIfAborted()
  if (mediaCacheKey(url) !== id) throw new Error('Media account changed')
  if (cache) {
    try {
      await cache.put(new Request(id), new Response(blob))
      return blob
    } catch { /* Try IndexedDB below. */ }
  }
  await transactMediaCache('readwrite', store =>
    signal.aborted ? undefined : store.put(blob, id),
  ).catch(() => { /* Storage failure must not prevent display. */ })
  return blob
}

/** Cache original bytes, including encrypted attachments, never decrypted chat data. */
export async function cachedMediaBlob(raw: string, signal?: AbortSignal): Promise<Blob> {
  signal?.throwIfAborted()
  const url = mediaUrl(raw)
  const id = mediaCacheKey(url)
  const existing = pending.get(id)
  if (existing) return subscribe(id, existing, signal)

  const controller = new AbortController()
  const task = loadMedia(url, id, controller.signal)
  const transfer = { task, controller, readers: 0 }
  pending.set(id, transfer)
  return subscribe(id, transfer, signal)
}
