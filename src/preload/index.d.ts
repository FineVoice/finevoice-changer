import { ElectronAPI } from '@electron-toolkit/preload'

interface SfxItem {
  id: string
  name: string
  prompt: string
  ext: string
}
interface SfxResult {
  error: string
  item?: SfxItem
  needKey?: boolean
}

interface AuthUser {
  uid: string
  name: string
  email: string
  avatar: string
}
interface ModelItem {
  id: string
  file: string
  size: number
  installed: boolean
  bytes: number
  downloading: boolean
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      listDevices: () => Promise<{ name: string; isInput: boolean; isDefault: boolean }[]>
      nativeVersion: () => Promise<string>
      appVersion: () => Promise<string>
      windowMin: () => Promise<void>
      windowClose: () => Promise<void>
      windowToggleMax: () => Promise<boolean>
      windowBounds: () => Promise<{ x: number; y: number; width: number; height: number }>
      windowSetBounds: (b: {
        x: number
        y: number
        width: number
        height: number
      }) => Promise<void>
      engineStart: (input: string, output: string, virtual: string, ai?: string) => Promise<string>
      vcableInstall: () => Promise<string>
      shortcutsSet: (items: { accel: string; id: string }[]) => Promise<string[]>
      onShortcutSlot: (cb: (id: string) => void) => () => void
      engineStop: () => Promise<void>
      engineSet: (s: {
        pitch: number
        formant: number
        reverb: number
        echo: number
        distortion: number
        ring?: number
        chorus?: number
        tremolo?: number
        phone?: number
        inputGain: number
        outputVolume: number
        virtualVolume: number
        gate: boolean
        suppress: boolean
      }) => Promise<void>
      engineStatus: () => Promise<{ level: number; notches: number }>
      fileProcess: (
        samples: Uint8Array,
        sampleRate: number,
        s: {
          pitch: number
          formant: number
          reverb: number
          echo: number
          distortion: number
          ring?: number
          chorus?: number
          tremolo?: number
          phone?: number
          inputGain: number
          outputVolume: number
          virtualVolume: number
          gate: boolean
          suppress: boolean
        }
      ) => Promise<Uint8Array>
      fileSave: (name: string, data: Uint8Array) => Promise<string>
      sfxGenerate: (prompt: string, duration: number) => Promise<SfxResult>
      sfxList: () => Promise<SfxItem[]>
      sfxRead: (id: string) => Promise<Uint8Array | null>
      sfxDelete: (id: string) => Promise<void>
      speakerPick: () => Promise<{ path: string; name: string; size: number } | null>
      speakerCreateLocal: (samples: Uint8Array) => Promise<{ id?: string; error?: string }>
      speakerCreate: (path: string) => Promise<{ id?: string; error?: string; needKey?: boolean }>
      speakerRead: (path: string) => Promise<Uint8Array | null>
      speakerDelete: (id: string) => Promise<void>
      modelsList: () => Promise<ModelItem[]>
      modelsDownload: (id: string) => Promise<{ error?: string }>
      modelsCancel: (id: string) => Promise<void>
      modelsDelete: (id: string) => Promise<void>
      modelsReveal: () => Promise<string>
      modelsDir: () => Promise<string>
      modelsChooseDir: () => Promise<{ dir?: string; error?: string }>
      modelsResetDir: () => Promise<{ dir?: string; error?: string }>
      authStatus: () => Promise<AuthUser | null>
      authLogin: () => Promise<{ user?: AuthUser; error?: string }>
      authCancel: () => Promise<void>
      authLogout: () => Promise<{ error?: string }>
      onModelsProgress: (
        cb: (p: { id: string; received: number; total: number; verifying?: boolean }) => void
      ) => () => void
    }
  }
}
