import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { createHash } from 'crypto'
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync
} from 'fs'
import { open } from 'fs/promises'
import { join } from 'path'

const BASE = 'https://huggingface.co/DennisFs/MeanVC2-speaker-onnx/resolve/main'

interface Item {
  id: string
  file: string
  size: number
}

const ITEMS: Item[] = [
  { id: 'speaker-int8', file: 'speaker.int8.onnx', size: 388_000_000 },
  { id: 'speaker-fp32', file: 'speaker.onnx', size: 1_300_000_000 }
]

const defaultDir = (): string => join(app.getPath('userData'), 'models', 'speaker')
const cfgFile = (): string => join(app.getPath('userData'), 'models-dir.txt')
const customDir = (): string => {
  try {
    return readFileSync(cfgFile(), 'utf8').trim()
  } catch {
    return ''
  }
}
const dir = (): string => {
  const d = customDir() || defaultDir()
  try {
    mkdirSync(d, { recursive: true })
    return d
  } catch {
    mkdirSync(defaultDir(), { recursive: true })
    return defaultDir()
  }
}
const find = (id: string): Item | undefined => ITEMS.find((i) => i.id === id)
const finalPath = (i: Item): string => join(dir(), i.file)
const partPath = (i: Item): string => `${finalPath(i)}.part`
const size = (p: string): number => (existsSync(p) ? statSync(p).size : 0)

const active = new Map<string, AbortController>()

export const speakerModelPath = (): string | null => {
  for (const i of ITEMS) if (existsSync(finalPath(i))) return finalPath(i)
  return null
}

async function checksums(signal: AbortSignal): Promise<Map<string, string>> {
  const res = await fetch(`${BASE}/SHA256SUMS`, { signal })
  if (!res.ok) throw new Error('校验文件获取失败')
  const out = new Map<string, string>()
  for (const line of (await res.text()).split(/\r?\n/)) {
    const m = /^([0-9a-f]{64})\s+\*?(.+)$/i.exec(line.trim())
    if (m) out.set(m[2].split('/').pop() as string, m[1].toLowerCase())
  }
  return out
}

function sha256(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const h = createHash('sha256')
    createReadStream(path)
      .on('data', (c) => h.update(c))
      .on('end', () => resolve(h.digest('hex')))
      .on('error', reject)
  })
}

async function download(item: Item, send: (p: Progress) => void): Promise<string | null> {
  if (active.has(item.id)) return '正在下载中'
  const ctl = new AbortController()
  active.set(item.id, ctl)
  const part = partPath(item)
  try {
    const sums = await checksums(ctl.signal)
    const want = sums.get(item.file)
    if (!want) return '校验信息缺失'

    let have = size(part)
    const res = await fetch(`${BASE}/speaker/${item.file}`, {
      headers: have ? { Range: `bytes=${have}-` } : {},
      signal: ctl.signal
    })
    if (res.status === 416) {
      unlinkSync(part)
      return '下载失败，请重试'
    }
    if (!res.ok || !res.body) return `下载失败（${res.status}）`
    if (res.status !== 206) have = 0
    const total = have + Number(res.headers.get('content-length') ?? item.size - have)

    const fh = await open(part, have ? 'a' : 'w')
    try {
      const reader = res.body.getReader()
      let last = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        await fh.write(value)
        have += value.length
        const now = Date.now()
        if (now - last > 200) {
          last = now
          send({ id: item.id, received: have, total })
        }
      }
    } finally {
      await fh.close()
    }

    send({ id: item.id, received: total, total, verifying: true })
    if ((await sha256(part)) !== want) {
      unlinkSync(part)
      return '文件校验失败，请重新下载'
    }
    renameSync(part, finalPath(item))
    return null
  } catch (e) {
    if (ctl.signal.aborted) return null
    return e instanceof Error && e.message === '校验文件获取失败' ? e.message : '网络异常，可稍后继续下载'
  } finally {
    active.delete(item.id)
  }
}

export interface Progress {
  id: string
  received: number
  total: number
  verifying?: boolean
}

export function registerModels(): void {
  ipcMain.handle('models:list', () =>
    ITEMS.map((i) => ({
      id: i.id,
      file: i.file,
      size: i.size,
      installed: existsSync(finalPath(i)),
      bytes: size(existsSync(finalPath(i)) ? finalPath(i) : partPath(i)),
      downloading: active.has(i.id)
    }))
  )
  ipcMain.handle('models:download', async (e, id: string) => {
    const item = find(String(id))
    if (!item) return { error: '未知模型' }
    const error = await download(item, (p) => {
      if (!e.sender.isDestroyed()) e.sender.send('models:progress', p)
    })
    return error ? { error } : {}
  })
  ipcMain.handle('models:cancel', (_e, id: string) => active.get(String(id))?.abort())
  ipcMain.handle('models:delete', (_e, id: string) => {
    const item = find(String(id))
    if (!item || active.has(item.id)) return
    for (const p of [finalPath(item), partPath(item)]) if (existsSync(p)) unlinkSync(p)
  })
  ipcMain.handle('models:reveal', () => shell.openPath(dir()))
  ipcMain.handle('models:dir', () => dir())
  ipcMain.handle('models:choose-dir', async (e) => {
    if (active.size) return { error: '下载进行中，无法更改路径' }
    const win = BrowserWindow.fromWebContents(e.sender)
    const opts = { properties: ['openDirectory', 'createDirectory'] as ('openDirectory' | 'createDirectory')[], defaultPath: dir() }
    const r = win ? await dialog.showOpenDialog(win, opts) : await dialog.showOpenDialog(opts)
    if (r.canceled || !r.filePaths[0]) return {}
    try {
      mkdirSync(r.filePaths[0], { recursive: true })
      writeFileSync(cfgFile(), r.filePaths[0])
    } catch {
      return { error: '无法使用该文件夹' }
    }
    return { dir: dir() }
  })
  ipcMain.handle('models:reset-dir', () => {
    if (active.size) return { error: '下载进行中，无法更改路径' }
    if (existsSync(cfgFile())) unlinkSync(cfgFile())
    return { dir: dir() }
  })
}
