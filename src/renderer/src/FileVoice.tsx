import { useRef, useState } from 'react'
import type { Voice } from './data'

type Tab = 'convert' | 'cover'
type Engine = 'local' | 'online'

interface Props {
  voices: Voice[]
  hasKey: boolean
  onNeedKey: () => void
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
          <small>{fmtSize(props.file.size)} · 点击更换</small>
          <button
            className="fv-drop-clear"
            title="移除"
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
          <b>拖入音频文件，或点击选择</b>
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
          {v.name}
        </button>
      ))}
    </div>
  )
}

export function FileVoice(props: Props): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('convert')
  const [engine, setEngine] = useState<Engine>('local')

  const [file, setFile] = useState<File | null>(null)
  const [voice, setVoice] = useState(props.voices[0]?.id ?? '')
  const [pitch, setPitch] = useState(0)
  const [format, setFormat] = useState('mp3')

  const [song, setSong] = useState<File | null>(null)
  const [model, setModel] = useState(props.voices[0]?.id ?? '')
  const [shift, setShift] = useState(0)
  const [vocal, setVocal] = useState(100)
  const [backing, setBacking] = useState(80)
  const [reverb, setReverb] = useState(20)

  const start = (what: string, ready: boolean): void => {
    if (!ready) return props.say(`请先选择${what}`)
    if (engine === 'online' && !props.hasKey) return props.onNeedKey()
    props.say('该功能即将上线', 2000)
  }

  return (
    <div className="fv">
      <div className="fv-head">
        <div className="fv-tabs">
          <button className={tab === 'convert' ? 'active' : ''} onClick={() => setTab('convert')}>
            变声文件
          </button>
          <button className={tab === 'cover' ? 'active' : ''} onClick={() => setTab('cover')}>
            AI Cover
          </button>
        </div>
        <div className="fv-engine" title="选择处理方式">
          <button className={engine === 'local' ? 'active' : ''} onClick={() => setEngine('local')}>
            本地模型
          </button>
          <button
            className={engine === 'online' ? 'active' : ''}
            onClick={() => setEngine('online')}
          >
            在线 FineVoice
          </button>
        </div>
      </div>
      <p className="fv-note">
        {engine === 'local'
          ? '在本机运行模型，文件不会上传，速度取决于你的电脑性能。'
          : '使用 FineVoice 云端服务，处理更快，需要填写 FineVoice API Key。'}
      </p>

      {tab === 'convert' ? (
        <div className="fv-body">
          <section className="fv-card">
            <h3>1. 选择音频</h3>
            <DropZone file={file} onFile={setFile} hint="支持 MP3 / WAV / M4A / FLAC / MP4，最长 10 分钟" />
          </section>
          <section className="fv-card">
            <h3>2. 选择声音</h3>
            <VoicePicker voices={props.voices} value={voice} onChange={setVoice} />
          </section>
          <section className="fv-card">
            <h3>3. 参数</h3>
            <Range label="音调" value={pitch} min={-12} max={12} unit=" 半音" onChange={setPitch} />
            <label className="fv-row">
              <span>输出格式</span>
              <select value={format} onChange={(e) => setFormat(e.target.value)}>
                <option value="mp3">MP3</option>
                <option value="wav">WAV</option>
                <option value="flac">FLAC</option>
              </select>
            </label>
          </section>
          <button className="fv-go" onClick={() => start('音频文件', !!file)}>
            开始转换
          </button>
        </div>
      ) : (
        <div className="fv-body">
          <section className="fv-card">
            <h3>1. 选择歌曲</h3>
            <DropZone file={song} onFile={setSong} hint="上传含人声的完整歌曲，将自动分离人声与伴奏" />
          </section>
          <section className="fv-card">
            <h3>2. 选择翻唱音色</h3>
            <VoicePicker voices={props.voices} value={model} onChange={setModel} />
          </section>
          <section className="fv-card">
            <h3>3. 混音参数</h3>
            <Range label="音调偏移" value={shift} min={-12} max={12} unit=" 半音" onChange={setShift} />
            <Range label="人声音量" value={vocal} min={0} max={100} unit="%" onChange={setVocal} />
            <Range label="伴奏音量" value={backing} min={0} max={100} unit="%" onChange={setBacking} />
            <Range label="人声混响" value={reverb} min={0} max={100} unit="%" onChange={setReverb} />
            <p className="fv-steps">人声分离 → 音色转换 → 混音合成</p>
          </section>
          <button className="fv-go" onClick={() => start('歌曲', !!song)}>
            生成 Cover
          </button>
        </div>
      )}
    </div>
  )
}
