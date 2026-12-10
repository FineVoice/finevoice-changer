import { createRequire } from 'module'
import { join } from 'path'
import { app } from 'electron'

export interface AudioDevice {
  name: string
  isInput: boolean
  isDefault: boolean
}

export interface VoiceSettings {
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

export interface Native {
  nativeVersion(): string
  listDevices(): AudioDevice[]
  engineStart(inputDevice: string, outputDevice: string, virtualDevice: string): void
  engineStop(): void
  /** Applies to the next engineStart; empty modelDir disables AI conversion. */
  engineSetAi(modelDir: string, speakerFile: string): void
  engineSet(s: VoiceSettings): void
  processBuffer(samples: Buffer, sampleRate: number, s: VoiceSettings): Buffer
  /** 16 kHz mono f32le PCM -> 256 f32le speaker embedding. */
  extractSpeaker(modelPath: string, samples: Buffer): Promise<Buffer>
  /** 16 kHz mono f32le PCM -> converted 16 kHz mono f32le PCM. */
  convertAi(modelDir: string, speakerFile: string, samples: Buffer): Promise<Buffer>
  engineLevel(): number
  engineNotches(): number
}

const require_ = createRequire(__filename)

export function loadNative(): Native {
  const base = app.isPackaged
    ? join(process.resourcesPath, 'native')
    : join(app.getAppPath(), 'native', 'dist')
  return require_(join(base, 'finevoice_native.node')) as Native
}
