import { ipcMain } from 'electron'
import { CLIENT_API_URL, CLIENT_PRODUCT } from './config'

export interface SiteNotice {
  id: string
  message: string
  link_url: string
  button_text: string
}
export interface AppUpdate {
  id: string
  title: string
  content: string
  version: string
  link_url: string
  force_update: boolean
  published_at: string
}

const platform = (): string | undefined =>
  process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'mac' : undefined

async function get<T>(path: string, params: Record<string, string | undefined>): Promise<T | null> {
  const q = new URLSearchParams({ product: CLIENT_PRODUCT })
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v)
  try {
    const res = await fetch(`${CLIENT_API_URL}${path}?${q}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000)
    })
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

export function registerClient(): void {
  ipcMain.handle('client:notice', async (_e, lang: string): Promise<SiteNotice | null> => {
    const r = await get<{ announcement: SiteNotice | null }>('/site-notice', {
      lang: lang === 'en' ? undefined : lang
    })
    return r?.announcement ?? null
  })
  // 请求失败返回 undefined，无更新消息返回 null
  ipcMain.handle('client:latest-update', async (): Promise<AppUpdate | null | undefined> => {
    const r = await get<{ update: AppUpdate | null }>('/app-updates/latest', {
      platform: platform()
    })
    return r ? r.update : undefined
  })
}
