import { useRef, useState } from 'react'
import type { Voice } from './data'
import { t } from './i18n'

interface Props {
  voices: Voice[]
  say: (msg: string, ms?: number) => void
}

const fmtSize = (n: number): string =>
  n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

function DropZone(props: {
  file: File | null
  hint: string
  onFile: (f: File | null) => void
}): React.JSX.Element {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const take = (f?: File): void => {
    if (f) props.onFile(f)
  }
  return (
    <div
      className={`fv-drop ${over ? 'over' : ''} ${props.file ? 'filled' : ''}`}
      onClick={() => input.current?.click()}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        take(e.dataTransfer.files[0])
      }}
    >
      <input
        ref={input}
        type="file"
        accept="audio/*,video/*"
        hidden
        onChange={(e) => {
          take(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {props.file ? (
        <>
          <span className="fv-drop-icon">🎵</span>
          <b>{props.file.name}</b>
          <small>
            {fmtSize(props.file.size)} · {t('点击更换')}
          </small>
          <button
            className="fv-drop-clear"
            title={t('移除')}
            onClick={(e) => {
              e.stopPropagation()
              props.onFile(null)
            }}
          >
            ×
          </button>
        </>
      ) : (
        <>
          <span className="fv-drop-icon">⬆</span>
          <b>{t('拖入音频文件，或点击选择')}</b>
          <small>{props.hint}</small>
        </>
      )}
    </div>
  )
}

function Range(props: {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (v: number) => void
}): React.JSX.Element {
  const pct = ((props.value - props.min) / (props.max - props.min)) * 100
  return (
    <label className="fv-range">
      <span>{props.label}</span>
      <input
        type="range"
        min={props.min}
        max={props.max}
        value={props.value}
        style={{ '--pct': `${pct}%` } as React.CSSProperties}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      <b>
        {props.value > 0 && props.min < 0 ? '+' : ''}
        {props.value}
        {props.unit}
      </b>
    </label>
  )
}

function VoicePicker(props: {
  voices: Voice[]
  value: string
  onChange: (id: string) => void
}): React.JSX.Element {
  return (
    <div className="fv-voices">
      {props.voices.map((v) => (
        <button
          key={v.id}
          className={props.value === v.id ? 'active' : ''}
          style={{ ['--hue' as string]: v.hue }}
          onClick={() => props.onChange(v.id)}
        >
          <span>{v.emoji}</span>
          {t(v.name)}
        </button>
      ))}
    </div>
  )
}

const encodeWav = (pcm: Float32Array, rate: number): Uint8Array => {
  const out = new DataView(new ArrayBuffer(44 + pcm.length * 2))
  const str = (o: number, s: string): void => {
    for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i))
  }
  str(0, 'RIFF')
  out.setUint32(4, 36 + pcm.length * 2, true)
  str(8, 'WAVEfmt ')
  out.setUint32(16, 16, true)
  out.setUint16(20, 1, true)
  out.setUint16(22, 1, true)
  out.setUint32(24, rate, true)
  out.setUint32(28, rate * 2, true)
  out.setUint16(32, 2, true)
  out.setUint16(34, 16, true)
  str(36, 'data')
  out.setUint32(40, pcm.length * 2, true)
  for (let i = 0; i < pcm.length; i++) {
    const v = Math.max(-1, Math.min(1, pcm[i]))
    out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true)
  }
  return new Uint8Array(out.buffer)
}

const MAX_SECONDS = 600

export function FileVoice(props: Props): React.JSX.Element {
  const [file, setFile] = useState<File | null>(null)
  const [voice, setVoice] = useState(props.voices[0]?.id ?? '')
  const [pitch, setPitch] = useState(0)
  const [busy, setBusy] = useState(false)

  const start = async (): Promise<void> => {
    if (!file) return props.say(t('请先选择{what}', { what: t('音频文件') }))
    const v = props.voices.find((x) => x.id === voice)
    if (!v || busy) return
    setBusy(true)
    props.say(t('正在转换…'), 60000)
    try {
      const ctx = new AudioContext()
      let audio: AudioBuffer
      try {
        audio = await ctx.decodeAudioData(await file.arrayBuffer())
      } finally {
        void ctx.close()
      }
      if (audio.duration > MAX_SECONDS) throw new Error('long')
      const rate = audio.sampleRate
      // mono downmix plus 1.5s of silence so reverb/echo tails are kept
      const mono = new Float32Array(audio.length + Math.round(rate * 1.5))
      for (let c = 0; c < audio.numberOfChannels; c++) {
        const ch = audio.getChannelData(c)
        for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / audio.numberOfChannels
      }
      const raw = await window.api.fileProcess(new Uint8Array(mono.buffer), rate, {
        ...v.params,
        pitch: v.params.pitch + pitch,
        inputGain: 66.7,
        outputVolume: 100,
        virtualVolume: 100,
        gate: false,
        suppress: false
      })
      const pcm = new Float32Array(
        raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
      )
      const name = file.name.replace(/\.[^.]+$/, '') + '_finevoice.wav'
      const saved = await window.api.fileSave(name, encodeWav(pcm, rate))
      props.say(saved ? t('已保存：{path}', { path: saved }) : t('已取消'), 3000)
    } catch (e) {
      props.say(
        e instanceof Error && e.message === 'long'
          ? t('文件过长，最长 10 分钟')
          : t('无法读取该音频文件'),
        3000
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fv">
      <div className="fv-head">
        <div className="fv-tabs">
          <button className="active">{t('变声文件')}</button>
        </div>
      </div>
      <p className="fv-note">{t('在本机运行模型，文件不会上传，速度取决于你的电脑性能。')}</p>

      <div className="fv-body">
        <section className="fv-card">
          <h3>{t('1. 选择音频')}</h3>
          <DropZone
            file={file}
            onFile={setFile}
            hint={t('支持 MP3 / WAV / M4A / FLAC / MP4，最长 10 分钟')}
          />
        </section>
        <section className="fv-card">
          <h3>{t('2. 选择声音')}</h3>
          <VoicePicker voices={props.voices} value={voice} onChange={setVoice} />
        </section>
        <section className="fv-card">
          <h3>{t('3. 参数')}</h3>
          <Range
            label={t('额外音调')}
            value={pitch}
            min={-12}
            max={12}
            unit={` ${t('半音')}`}
            onChange={setPitch}
          />
          <p className="fv-note">{t('输出格式：WAV')}</p>
        </section>
        <button className="fv-go" disabled={busy} onClick={() => void start()}>
          {busy ? t('正在转换…') : t('开始转换')}
        </button>
      </div>
    </div>
  )
}
