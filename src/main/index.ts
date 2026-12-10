import { app, shell, BrowserWindow, ipcMain, dialog, screen } from 'electron'
import { writeFile } from 'fs/promises'
import { existsSync } from 'fs'
import { loadNative, type VoiceSettings } from './native'
import { registerSpeaker, speakerPath } from './speaker'
import { registerModels } from './models'
import { registerAuth } from './auth'
import { registerSfx } from './sfx'
import { registerClient } from './client'
import { registerUpdater } from './updater'
import { registerVcable } from './vcable'
import { registerShortcuts } from './shortcuts'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1060,
    height: 700,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'win32'
      ? { frame: false, transparent: true, hasShadow: false, backgroundColor: '#00000000' }
      : {
          backgroundColor: '#08080e',
          titleBarStyle: 'hidden' as const,
          trafficLightPosition: { x: 16, y: 16 }
        }),
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  registerModels()
  registerAuth()
  registerClient()
  registerUpdater()
  ipcMain.handle('app:version', () => app.getVersion())
  ipcMain.handle('window:min', (e) => BrowserWindow.fromWebContents(e.sender)?.minimize())
  ipcMain.handle('window:close', (e) => BrowserWindow.fromWebContents(e.sender)?.close())
  ipcMain.handle('window:get-bounds', (e) => BrowserWindow.fromWebContents(e.sender)?.getBounds())
  ipcMain.handle('window:set-bounds', (e, b: Electron.Rectangle) => {
    BrowserWindow.fromWebContents(e.sender)?.setBounds(b)
  })
  // 透明窗口无法使用系统最大化，手动铺满工作区并记住原尺寸
  const restore = new WeakMap<BrowserWindow, Electron.Rectangle>()
  ipcMain.handle('window:toggle-max', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (!win) return false
    const prev = restore.get(win)
    if (prev) {
      restore.delete(win)
      win.setBounds(prev)
      return false
    }
    const b = win.getBounds()
    restore.set(win, b)
    win.setBounds(screen.getDisplayMatching(b).workArea)
    return true
  })
  registerSfx()
  registerVcable()
  registerShortcuts()
  const native = loadNative()
  const resolveAi = (ai: string): { dir: string; spk: string } | null => {
    const dir = app.isPackaged
      ? join(process.resourcesPath, 'ai')
      : join(app.getAppPath(), 'research', 'meanvc', 'models')
    const spk = ai.startsWith('custom:')
      ? speakerPath(ai.slice(7))
      : join(dir, `${ai.replace(/[^\w-]/g, '')}.spk`)
    return existsSync(join(dir, 'vc.onnx')) && existsSync(spk) ? { dir, spk } : null
  }
  registerSpeaker(native)
  ipcMain.handle('audio:list-devices', () => native.listDevices())
  ipcMain.handle('audio:native-version', () => native.nativeVersion())
  ipcMain.handle('engine:start', (_e, input: string, output: string, virtual: string, ai = '') => {
    try {
      if (ai) {
        const r = resolveAi(ai)
        if (!r) return 'AI 模型文件缺失'
        native.engineSetAi(r.dir, r.spk)
      } else {
        native.engineSetAi('', '')
      }
      native.engineStart(input, output, virtual)
      return ''
    } catch (err) {
      return err instanceof Error ? err.message : String(err)
    }
  })
  ipcMain.handle('engine:stop', () => native.engineStop())
  ipcMain.handle('engine:set', (_e, s: VoiceSettings) => native.engineSet(s))
  ipcMain.handle('engine:status', () => ({
    level: native.engineLevel(),
    notches: native.engineNotches()
  }))
  ipcMain.handle('file:process', (_e, samples: Uint8Array, sampleRate: number, s: VoiceSettings) =>
    native.processBuffer(Buffer.from(samples), sampleRate, s)
  )
  ipcMain.handle('file:convert-ai', async (_e, samples: Uint8Array, ai: string) => {
    const r = resolveAi(ai)
    if (!r) return 'AI 模型文件缺失'
    try {
      return await native.convertAi(r.dir, r.spk, Buffer.from(samples))
    } catch (err) {
      return err instanceof Error ? err.message : String(err)
    }
  })
  ipcMain.handle('file:save', async (e, name: string, data: Uint8Array) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    const opts = { defaultPath: name, filters: [{ name: 'WAV', extensions: ['wav'] }] }
    const r = win ? await dialog.showSaveDialog(win, opts) : await dialog.showSaveDialog(opts)
    if (r.canceled || !r.filePath) return ''
    await writeFile(r.filePath, Buffer.from(data))
    return r.filePath
  })
  app.on('before-quit', () => native.engineStop())

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
