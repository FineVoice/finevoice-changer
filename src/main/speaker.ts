import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'fs'
import { basename, extname, join } from 'path'
import { randomUUID } from 'crypto'
import { clearAuth, getToken } from './auth'
import { speakerModelPath } from './models'
import type { Native } from './native'

import { SPEAKER_API_URL as ENDPOINT } from './config'
const MAX_BYTES = 5 * 1024 * 1024
const SPK_BYTES = 1024
const EXT = ['wav', 'mp3', 'm4a', 'flac', 'ogg', 'aac']
const MIME: Record<string, string> = {
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
  ogg: 'audio/ogg',
  aac: 'audio/aac'
}

const voiceDir = (): string => {
  const d = join(app.getPath('userData'), 'voices')
  mkdirSync(d, { recursive: true })
  return d
}
const safeId = (id: string): string => id.replace(/[^\w-]/g, '')
const picked = new Set<string>()

export const speakerPath = (id: string): string => join(voiceDir(), `${safeId(id)}.spk`)

export interface SpeakerResult {
  id?: string
  error?: string
  needKey?: boolean
}

function detailOf(body: unknown): string {
  const d = (body as { detail?: unknown } | null)?.detail
  return typeof d === 'string' ? d : d ? JSON.stringify(d) : ''
}

async function create(path: string): Promise<SpeakerResult> {
  const token = getToken()
  if (!token) return { needKey: true, error: '请先登录' }
  const ext = extname(path).slice(1).toLowerCase()
  if (!EXT.includes(ext)) return { error: '不支持的音频格式' }
  if (statSync(path).size > MAX_BYTES) return { error: '音频不能超过 5MB' }

  const form = new FormData()
  form.append('file', new Blob([readFileSync(path)], { type: MIME[ext] }), basename(path))
  let res: Response
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
      signal: AbortSignal.timeout(120_000)
    })
  } catch {
    return { error: '网络异常，请检查网络后重试' }
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const detail = detailOf(body)
    if (res.status === 401) {
      clearAuth()
      return { needKey: true, error: '登录已过期，请重新登录' }
    }
    if (res.status === 413) return { error: '音频不能超过 5MB' }
    if (res.status === 429) return { error: '请求太频繁，请稍后重试' }
    if (res.status === 400) return { error: detail || '音频不符合要求（需 3~30 秒清晰人声）' }
    return { error: detail || `服务暂不可用（${res.status}）` }
  }

  const url = (body as { url?: unknown } | null)?.url
  if (typeof url !== 'string' || !/^https:\/\//i.test(url)) return { error: '服务返回异常' }
  try {
    const spk = Buffer.from(await (await fetch(url, { signal: AbortSignal.timeout(30_000) })).arrayBuffer())
    if (spk.length !== SPK_BYTES) return { error: '声音文件异常，请重试' }
    const id = randomUUID()
    writeFileSync(speakerPath(id), spk)
    return { id }
  } catch {
    return { error: '下载声音文件失败，请重试' }
  }
}

export function registerSpeaker(native: Native): void {
  ipcMain.handle('speaker:create-local', async (_e, data: Uint8Array): Promise<SpeakerResult> => {
    const model = speakerModelPath()
    if (!model) return { error: '请先在“模型”页下载说话人编码器' }
    try {
      const emb = await native.extractSpeaker(model, Buffer.from(data))
      if (emb.length !== SPK_BYTES) return { error: '声音文件异常，请重试' }
      const id = randomUUID()
      writeFileSync(speakerPath(id), emb)
      return { id }
    } catch (e) {
      return { error: e instanceof Error ? e.message : '本地提取失败' }
    }
  })
  ipcMain.handle('speaker:pick', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    const opts = {
      properties: ['openFile' as const],
      filters: [{ name: 'Audio', extensions: EXT }]
    }
    const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
    if (r.canceled || !r.filePaths[0]) return null
    const path = r.filePaths[0]
    picked.add(path)
    return { path, name: basename(path), size: statSync(path).size }
  })
  ipcMain.handle('speaker:read', (_e, path: string) => {
    if (!picked.has(path) || statSync(path).size > MAX_BYTES) return null
    return readFileSync(path)
  })
  ipcMain.handle('speaker:create', (_e, path: string) => create(String(path)))
  ipcMain.handle('speaker:delete', (_e, id: string) => {
    const p = speakerPath(id)
    if (existsSync(p)) unlinkSync(p)
  })
}
