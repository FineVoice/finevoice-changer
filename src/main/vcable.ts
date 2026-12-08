import { app, ipcMain, shell } from 'electron'
import { execFile } from 'child_process'
import { mkdir, rm, writeFile } from 'fs/promises'
import { join } from 'path'

const PACK_URL = 'https://download.vb-audio.com/Download_CABLE/VBCABLE_Driver_Pack46.zip'

function expand(zip: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-Command',
        `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${dest}' -Force`
      ],
      (err) => (err ? reject(err) : resolve())
    )
  })
}

// Downloads the official driver pack and launches its installer (Windows asks for admin itself).
export function registerVcable(): void {
  ipcMain.handle('vcable:install', async (): Promise<string> => {
    if (process.platform !== 'win32') return '仅支持 Windows'
    try {
      const dir = join(app.getPath('temp'), 'finevoice-vbcable')
      await rm(dir, { recursive: true, force: true })
      await mkdir(dir, { recursive: true })
      const res = await fetch(PACK_URL)
      if (!res.ok) return `下载失败（HTTP ${res.status}）`
      const zip = join(dir, 'pack.zip')
      await writeFile(zip, Buffer.from(await res.arrayBuffer()))
      await expand(zip, dir)
      const setup = join(
        dir,
        process.arch === 'ia32' ? 'VBCABLE_Setup.exe' : 'VBCABLE_Setup_x64.exe'
      )
      return (await shell.openPath(setup)) || ''
    } catch (e) {
      return e instanceof Error ? e.message : String(e)
    }
  })
}
