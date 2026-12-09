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

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      listDevices: () => Promise<{ name: string; isInput: boolean; isDefault: boolean }[]>
      nativeVersion: () => Promise<string>
      appVersion: () => Promise<string>
      windowDim: (on: boolean) => Promise<void>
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
          inputGain: number
          outputVolume: number
          virtualVolume: number
          gate: boolean
          suppress: boolean
        }
      ) => Promise<Uint8Array>
      fileSave: (name: string, data: Uint8Array) => Promise<string>
      apiKeyHas: () => Promise<boolean>
      apiKeySet: (key: string) => Promise<string>
      sfxGenerate: (prompt: string, duration: number) => Promise<SfxResult>
      sfxList: () => Promise<SfxItem[]>
      sfxRead: (id: string) => Promise<Uint8Array | null>
      sfxDelete: (id: string) => Promise<void>
      speakerPick: () => Promise<{ path: string; name: string; size: number } | null>
      speakerCreate: (path: string) => Promise<{ id?: string; error?: string; needKey?: boolean }>
      speakerRead: (path: string) => Promise<Uint8Array | null>
      speakerDelete: (id: string) => Promise<void>
    }
  }
}
