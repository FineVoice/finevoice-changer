import { app, ipcMain } from 'electron'
import { randomUUID } from 'crypto'
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'
import { clearAuth, getToken } from './auth'

const API_BASE_URL = import.meta.env.MAIN_VITE_SFX_API_URL
const POLL_INTERVAL = 3000
const POLL_TIMEOUT = 5 * 60 * 1000

export interface SfxItem {
  id: string
  name: string
  prompt: string
  ext: string
}
interface TaskResponse {
  status?: number | string
  url?: string
  urls?: string[]
  taskId?: string
  error?: { code?: string; message?: string } | null
}
interface Result {
  error: string
  item?: SfxItem
  needKey?: boolean
}

class SfxError extends Error {
  needKey = false
}

const dir = (): string => {
  const d = join(app.getPath('userData'), 'sfx')
  if (!existsSync(d)) mkdirSync(d, { recursive: true })
  return d
}
const indexFile = (): string => join(dir(), 'index.json')

function readIndex(): SfxItem[] {
  try {
    return existsSync(indexFile()) ? (JSON.parse(readFileSync(indexFile(), 'utf8')) as SfxItem[]) : []
  } catch {
    return []
  }
}
const writeIndex = (items: SfxItem[]): void => writeFileSync(indexFile(), JSON.stringify(items))

async function call(path: string, token: string, body?: unknown): Promise<TaskResponse> {
  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new SfxError('网络连接失败，请检查网络')
  }
  if (res.status === 401 || res.status === 403) {
    clearAuth()
    const err = new SfxError('登录已过期，请重新登录')
    err.needKey = true
    throw err
  }
  const data = (await res.json().catch(() => ({}))) as TaskResponse
  if (res.status === 422) throw new SfxError('提示词无效，请修改后重试')
  if (res.status >= 500 && !data.taskId) throw new SfxError('服务暂时不可用，请稍后重试')
  return data
}

const failed = (r: TaskResponse): boolean =>
  r.status === 'failed' || (typeof r.status === 'number' && r.status >= 4)
const done = (r: TaskResponse): boolean => r.status === 'success' || r.status === 3
const urlOf = (r: TaskResponse): string | undefined => r.url || r.urls?.[0]
const apiError = (r: TaskResponse): string =>
  r.error && (r.error.code || r.error.message) && r.error.code !== 'failed'
    ? r.error.message || '生成失败，请稍后重试'
    : ''

async function generate(prompt: string, duration: number): Promise<SfxItem> {
  const token = getToken()
  if (!token) {
    const err = new SfxError('请先登录')
    err.needKey = true
    throw err
  }
  const first = await call('/v1/audio/sfx-generation', token, {
    prompt,
    duration,
    useAsync: true
  })
  const msg = apiError(first)
  if (msg && !first.taskId) throw new SfxError(msg)

  let result = first
  if (!urlOf(result) || !done(result)) {
    if (!first.taskId) throw new SfxError(msg || '生成失败，请稍后重试')
    const deadline = Date.now() + POLL_TIMEOUT
    for (;;) {
      if (Date.now() > deadline) throw new SfxError('生成超时，请稍后重试')
      await new Promise((r) => setTimeout(r, POLL_INTERVAL))
      result = await call(`/v1/task/${first.taskId}`, token)
      if (failed(result)) throw new SfxError(result.error?.message || '生成失败，请稍后重试')
      if (done(result) && urlOf(result)) break
    }
  }

  let file: Response
  try {
    file = await fetch(urlOf(result)!)
  } catch {
    throw new SfxError('音效下载失败')
  }
  if (!file.ok) throw new SfxError('音效下载失败')
  const ext = /\.(mp3|wav|ogg|m4a|flac)(\?|$)/i.exec(urlOf(result)!)?.[1].toLowerCase() ?? 'mp3'
  const id = randomUUID()
  writeFileSync(join(dir(), `${id}.${ext}`), Buffer.from(await file.arrayBuffer()))
  const item: SfxItem = { id, name: prompt.slice(0, 12), prompt, ext }
  writeIndex([item, ...readIndex()])
  return item
}

export function registerSfx(): void {
  ipcMain.handle('sfx:generate', async (_e, prompt: string, duration: number): Promise<Result> => {
    try {
      const text = String(prompt ?? '').trim()
      if (!text) return { error: '请输入音效描述' }
      const d = Math.min(30, Math.max(1, Number(duration) || 5))
      return { error: '', item: await generate(text, d) }
    } catch (e) {
      if (e instanceof SfxError) return { error: e.message, needKey: e.needKey }
      return { error: '生成失败，请稍后重试' }
    }
  })

  ipcMain.handle('sfx:list', () => readIndex())

  ipcMain.handle('sfx:read', (_e, id: string): Uint8Array | null => {
    const item = readIndex().find((i) => i.id === id)
    if (!item) return null
    try {
      return readFileSync(join(dir(), `${item.id}.${item.ext}`))
    } catch {
      return null
    }
  })

  ipcMain.handle('sfx:delete', (_e, id: string) => {
    const items = readIndex()
    const item = items.find((i) => i.id === id)
    if (!item) return
    try {
      unlinkSync(join(dir(), `${item.id}.${item.ext}`))
    } catch {
      /* already gone */
    }
    writeIndex(items.filter((i) => i.id !== id))
  })
}
