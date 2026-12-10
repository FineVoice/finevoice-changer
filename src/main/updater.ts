import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { spawn } from 'child_process'
import { createWriteStream, mkdirSync, rmSync } from 'fs'
import { basename, join } from 'path'

const EXT = process.platform === 'win32' ? ['.exe'] : ['.dmg', '.pkg']
let downloaded = ''

const progress = (p: number): void => {
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('updater:progress', p)
}

// 链接必须直接指向安装包；返回是否下载完成，失败时由界面回退到打开下载页
async function download(url: string): Promise<boolean> {
  try {
    const u = new URL(url)
    const name = basename(decodeURIComponent(u.pathname)).replace(/[^\w.\- ]/g, '_')
    if (u.protocol !== 'https:' || !EXT.some((e) => name.toLowerCase().endsWith(e))) return false

    const res = await fetch(u, { signal: AbortSignal.timeout(30 * 60 * 1000) })
    if (!res.ok || !res.body) return false
    const total = Number(res.headers.get('content-length')) || 0

    const dir = join(app.getPath('temp'), 'finevoice-update')
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(dir, { recursive: true })
    const file = join(dir, name)
    const out = createWriteStream(file)
    let got = 0
    for await (const chunk of res.body) {
      got += chunk.length
      if (!out.write(chunk)) await new Promise<void>((r) => out.once('drain', r))
      if (total) progress(Math.min(100, Math.round((got / total) * 100)))
    }
    await new Promise<void>((r, j) => out.end((e?: Error | null) => (e ? j(e) : r())))
    if (total && got !== total) return false
    downloaded = file
    return true
  } catch (e) {
    console.error('update download failed', e)
    return false
  }
}

export function registerUpdater(): void {
  ipcMain.handle('updater:download', (_e, url: string) => download(url))
  ipcMain.handle('updater:install', async () => {
    if (!downloaded) return
    if (process.platform === 'win32') {
      spawn(downloaded, [], { detached: true, stdio: 'ignore' }).unref()
    } else {
      await shell.openPath(downloaded)
    }
    app.quit()
  })
}
