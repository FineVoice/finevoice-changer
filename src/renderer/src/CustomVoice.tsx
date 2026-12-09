import { useEffect, useRef, useState } from 'react'
import { t } from './i18n'
import { getVoiceMode } from './Models'
import type { Voice } from './data'

// 重采样到 16 kHz 单声道并只保留前 15 秒，返回 f32le 字节
async function toPcm16k(buf: AudioBuffer): Promise<Uint8Array> {
  const len = Math.ceil(Math.min(buf.duration, 15) * 16000)
  const ctx = new OfflineAudioContext(1, len, 16000)
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.connect(ctx.destination)
  src.start()
  const out = await ctx.startRendering()
  const pcm = out.getChannelData(0)
  return new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength)
}

const MAX = 5 * 1024 * 1024
const RULES = [
  '时长 3~15 秒即可，更长的部分不会被使用',
  '只有一个人说话，不要多人对话',
  '环境安静，无背景音乐、噪音和回声',
  '音量适中，不要爆音或过小',
  '自然语速，吐字清晰；不要唱歌或夸张表演',
  '格式 WAV / MP3 / M4A / FLAC / OGG / AAC，不超过 5MB'
]

export function Face(props: { v: Pick<Voice, 'emoji' | 'avatar'> }): React.JSX.Element {
  return props.v.avatar ? (
    <img className="face-img" src={props.v.avatar} alt="" draggable={false} />
  ) : (
    <>{props.v.emoji}</>
  )
}

// 居中裁成正方形并缩到 128px，存为小体积 data URL
async function toAvatar(file: File): Promise<string> {
  const img = await createImageBitmap(file)
  const side = Math.min(img.width, img.height)
  const c = document.createElement('canvas')
  c.width = c.height = 128
  c.getContext('2d')!.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    128,
    128
  )
  img.close()
  return c.toDataURL('image/webp', 0.85)
}

export function CustomVoiceModal(props: {
  onClose: () => void
  onNeedKey: () => void
  onCreated: (id: string, name: string, avatar: string) => void
}): React.JSX.Element {
  const [file, setFile] = useState<{ path: string; name: string; size: number } | null>(null)
  const [name, setName] = useState('')
  const [avatar, setAvatar] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const imgRef = useRef<HTMLInputElement>(null)
  const ctxRef = useRef<AudioContext | undefined>(undefined)
  const bufRef = useRef<AudioBuffer | undefined>(undefined)
  const srcRef = useRef<AudioBufferSourceNode | undefined>(undefined)
  const [dur, setDur] = useState(0)
  const [playing, setPlaying] = useState(false)

  const stop = (): void => {
    srcRef.current?.stop()
    srcRef.current = undefined
    setPlaying(false)
  }
  useEffect(() => () => {
    srcRef.current?.stop()
    void ctxRef.current?.close()
  }, [])

  const toggle = (): void => {
    if (playing) return stop()
    const buf = bufRef.current
    if (!buf) return
    const ctx = (ctxRef.current ??= new AudioContext())
    void ctx.resume()
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.connect(ctx.destination)
    src.onended = () => {
      if (srcRef.current === src) stop()
    }
    src.start()
    srcRef.current = src
    setPlaying(true)
  }

  const remove = (): void => {
    stop()
    bufRef.current = undefined
    setFile(null)
    setDur(0)
    setError('')
  }

  const pick = async (): Promise<void> => {
    const f = await window.api.speakerPick()
    if (!f) return
    stop()
    bufRef.current = undefined
    setDur(0)
    setFile(f)
    setError(f.size > MAX ? t('音频不能超过 5MB') : '')
    if (!name) setName(f.name.replace(/\.[^.]+$/, '').slice(0, 20))
    const bytes = await window.api.speakerRead(f.path)
    if (!bytes) return
    try {
      const ctx = (ctxRef.current ??= new AudioContext())
      const buf = await ctx.decodeAudioData(bytes.slice().buffer)
      bufRef.current = buf
      setDur(buf.duration)
      if (buf.duration < 3 || buf.duration > 30) setError(t('音频时长需在 3~30 秒之间'))
    } catch {
      setError(t('音频无法播放'))
    }
  }

  const pickAvatar = async (f?: File): Promise<void> => {
    if (!f) return
    try {
      setAvatar(await toAvatar(f))
    } catch {
      setError(t('头像文件无法读取'))
    }
  }

  const submit = async (): Promise<void> => {
    if (!file || !name.trim() || busy) return
    setBusy(true)
    setError('')
    if (getVoiceMode() === 'local') {
      const buf = bufRef.current
      if (!buf) {
        setBusy(false)
        return setError(t('音频无法播放'))
      }
      try {
        const r = await window.api.speakerCreateLocal(await toPcm16k(buf))
        setBusy(false)
        if (r.error || !r.id) return setError(t(r.error || '创建失败'))
        return props.onCreated(r.id, name.trim(), avatar)
      } catch {
        setBusy(false)
        return setError(t('创建失败'))
      }
    }
    const r = await window.api.speakerCreate(file.path)
    setBusy(false)
    if (r.needKey) {
      props.onClose()
      return props.onNeedKey()
    }
    if (r.error || !r.id) return setError(t(r.error || '创建失败'))
    props.onCreated(r.id, name.trim(), avatar)
  }

  const tooBig = !!file && file.size > MAX
  const badLen = dur > 0 && (dur < 3 || dur > 30)

  return (
    <div className="scrim" onMouseDown={busy ? undefined : props.onClose}>
      <form
        className="cv-modal"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <button type="button" className="sfx-close" onClick={props.onClose} disabled={busy}>
          ×
        </button>
        <h2>{t('创建我的 AI 声音')}</h2>

        <div className="cv-head">
          <button
            type="button"
            className="cv-avatar"
            title={t('点击上传头像（可选）')}
            disabled={busy}
            onClick={() => imgRef.current?.click()}
          >
            {avatar ? <img src={avatar} alt="" /> : <span>🎙️</span>}
            <i>{t('头像')}</i>
          </button>
          <input
            ref={imgRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,.webp"
            hidden
            onChange={(e) => {
              void pickAvatar(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          <input
            className="cv-name"
            placeholder={t('给声音起个名字')}
            maxLength={20}
            value={name}
            disabled={busy}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="cv-label">{t('声音素材')}</div>
        {file ? (
          <div className="cv-preview">
            <button type="button" className="cv-play" disabled={!dur || busy} onClick={toggle}>
              {playing ? '■' : '▶'}
            </button>
            <div className="cv-pinfo">
              <b title={file.name}>{file.name}</b>
              <div className="cv-bar">
                <i
                  key={playing ? 'run' : 'idle'}
                  className={playing ? 'run' : ''}
                  style={{ animationDuration: `${dur || 1}s` }}
                />
              </div>
              <span>
                {(file.size / 1048576).toFixed(1)} MB{dur > 0 && ` · ${dur.toFixed(1)} s`}
              </span>
            </div>
            <button
              type="button"
              className="cv-remove"
              title={t('移除并重新选择')}
              disabled={busy}
              onClick={remove}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ) : (
          <button type="button" className="cv-drop" disabled={busy} onClick={() => void pick()}>
            <b>{t('点击选择音频文件')}</b>
            <span>WAV / MP3 / M4A / FLAC</span>
          </button>
        )}

        <div className="cv-rules">
          <div className="cv-label">{t('录音要求')}</div>
          <ul>
            {RULES.map((r) => (
              <li key={r}>{t(r)}</li>
            ))}
          </ul>
        </div>
        <p className="cv-note">
          {t('请仅使用你本人或已获授权的声音，音频将上传至服务器生成声音模型。')}
        </p>

        {error && <p className="cv-error">{error}</p>}
        <button
          type="submit"
          className="sfx-submit"
          disabled={busy || !file || tooBig || badLen || !name.trim()}
        >
          {busy ? t('生成中，请稍候…') : t('开始创建')}
        </button>
      </form>
    </div>
  )
}
