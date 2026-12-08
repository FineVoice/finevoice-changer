import { app, ipcMain, safeStorage } from 'electron'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'fs'
import { join } from 'path'

const keyFile = (): string => join(app.getPath('userData'), 'apikey.bin')

let cached: string | null | undefined

export function getApiKey(): string | null {
  if (cached !== undefined) return cached
  try {
    cached =
      existsSync(keyFile()) && safeStorage.isEncryptionAvailable()
        ? safeStorage.decryptString(readFileSync(keyFile()))
        : null
  } catch {
    cached = null
  }
  return cached
}

export function registerApiKey(): void {
  ipcMain.handle('apikey:has', () => !!getApiKey())

  ipcMain.handle('apikey:set', (_e, key: string): string => {
    const value = String(key ?? '').trim()
    if (!value) {
      cached = null
      if (existsSync(keyFile())) unlinkSync(keyFile())
      return ''
    }
    if (!safeStorage.isEncryptionAvailable()) return '当前系统不支持安全存储，无法保存 API Key'
    writeFileSync(keyFile(), safeStorage.encryptString(value))
    cached = value
    return ''
  })
}
