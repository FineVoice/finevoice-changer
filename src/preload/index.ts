import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
type Rect = { x: number; y: number; width: number; height: number }
const api = {
  listDevices: (): Promise<{ name: string; isInput: boolean; isDefault: boolean }[]> =>
    ipcRenderer.invoke('audio:list-devices'),
  nativeVersion: (): Promise<string> => ipcRenderer.invoke('audio:native-version'),
  appVersion: (): Promise<string> => ipcRenderer.invoke('app:version'),
  clientNotice: (lang: string): Promise<unknown> => ipcRenderer.invoke('client:notice', lang),
  clientLatestUpdate: (): Promise<unknown> => ipcRenderer.invoke('client:latest-update'),
  windowMin: (): Promise<void> => ipcRenderer.invoke('window:min'),
  windowClose: (): Promise<void> => ipcRenderer.invoke('window:close'),
  windowToggleMax: (): Promise<boolean> => ipcRenderer.invoke('window:toggle-max'),
  windowBounds: (): Promise<Rect> => ipcRenderer.invoke('window:get-bounds'),
  windowSetBounds: (b: Rect): Promise<void> => ipcRenderer.invoke('window:set-bounds', b),
  engineStart: (input: string, output: string, virtual: string, ai = ''): Promise<string> =>
    ipcRenderer.invoke('engine:start', input, output, virtual, ai),
  engineStop: (): Promise<void> => ipcRenderer.invoke('engine:stop'),
  vcableInstall: (): Promise<string> => ipcRenderer.invoke('vcable:install'),
  shortcutsSet: (items: { accel: string; id: string }[]): Promise<string[]> =>
    ipcRenderer.invoke('shortcuts:set', items),
  onShortcutSlot: (cb: (id: string) => void): (() => void) => {
    const fn = (_e: unknown, id: string): void => cb(id)
    ipcRenderer.on('shortcuts:slot', fn)
    return () => ipcRenderer.removeListener('shortcuts:slot', fn)
  },
  updaterDownload: (url: string): Promise<boolean> => ipcRenderer.invoke('updater:download', url),
  updaterInstall: (): Promise<void> => ipcRenderer.invoke('updater:install'),
  onUpdaterProgress: (cb: (percent: number) => void): (() => void) => {
    const fn = (_e: unknown, p: number): void => cb(p)
    ipcRenderer.on('updater:progress', fn)
    return () => ipcRenderer.removeListener('updater:progress', fn)
  },
  engineSet: (s: unknown): Promise<void> => ipcRenderer.invoke('engine:set', s),
  engineStatus: (): Promise<{ level: number; notches: number }> =>
    ipcRenderer.invoke('engine:status'),
  fileProcess: (samples: Uint8Array, sampleRate: number, s: unknown): Promise<Uint8Array> =>
    ipcRenderer.invoke('file:process', samples, sampleRate, s),
  fileConvertAi: (samples: Uint8Array, ai: string): Promise<Uint8Array | string> =>
    ipcRenderer.invoke('file:convert-ai', samples, ai),
  fileSave: (name: string, data: Uint8Array): Promise<string> =>
    ipcRenderer.invoke('file:save', name, data),
  sfxGenerate: (prompt: string, duration: number, category: string): Promise<unknown> =>
    ipcRenderer.invoke('sfx:generate', prompt, duration, category),
  sfxList: (): Promise<unknown> => ipcRenderer.invoke('sfx:list'),
  sfxImport: (name: string, ext: string, data: Uint8Array, category: string): Promise<unknown> =>
    ipcRenderer.invoke('sfx:import', name, ext, data, category),
  sfxRead: (id: string): Promise<Uint8Array | null> => ipcRenderer.invoke('sfx:read', id),
  sfxDelete: (id: string): Promise<void> => ipcRenderer.invoke('sfx:delete', id),
  speakerPick: (): Promise<{ path: string; name: string; size: number } | null> =>
    ipcRenderer.invoke('speaker:pick'),
  speakerCreateLocal: (samples: Uint8Array): Promise<{ id?: string; error?: string }> =>
    ipcRenderer.invoke('speaker:create-local', samples),
  speakerCreate: (path: string): Promise<{ id?: string; error?: string; needKey?: boolean }> =>
    ipcRenderer.invoke('speaker:create', path),
  speakerRead: (path: string): Promise<Uint8Array | null> =>
    ipcRenderer.invoke('speaker:read', path),
  speakerDelete: (id: string): Promise<void> => ipcRenderer.invoke('speaker:delete', id),
  modelsList: (): Promise<unknown> => ipcRenderer.invoke('models:list'),
  modelsDownload: (id: string): Promise<{ error?: string }> =>
    ipcRenderer.invoke('models:download', id),
  modelsCancel: (id: string): Promise<void> => ipcRenderer.invoke('models:cancel', id),
  modelsDelete: (id: string): Promise<void> => ipcRenderer.invoke('models:delete', id),
  modelsReveal: (): Promise<string> => ipcRenderer.invoke('models:reveal'),
  modelsDir: (): Promise<string> => ipcRenderer.invoke('models:dir'),
  modelsChooseDir: (): Promise<{ dir?: string; error?: string }> =>
    ipcRenderer.invoke('models:choose-dir'),
  modelsResetDir: (): Promise<{ dir?: string; error?: string }> =>
    ipcRenderer.invoke('models:reset-dir'),
  authStatus: (): Promise<unknown> => ipcRenderer.invoke('auth:status'),
  authLogin: (): Promise<{ user?: unknown; error?: string }> => ipcRenderer.invoke('auth:login'),
  authCancel: (): Promise<void> => ipcRenderer.invoke('auth:cancel'),
  authLogout: (): Promise<{ error?: string }> => ipcRenderer.invoke('auth:logout'),
  onModelsProgress: (
    cb: (p: { id: string; received: number; total: number; verifying?: boolean }) => void
  ): (() => void) => {
    const fn = (
      _e: unknown,
      p: { id: string; received: number; total: number; verifying?: boolean }
    ): void => cb(p)
    ipcRenderer.on('models:progress', fn)
    return () => ipcRenderer.removeListener('models:progress', fn)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
