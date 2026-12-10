import { useState } from 'react'
import { t } from './i18n'
import { AiVoiceForm } from './CustomVoice'
import { VOICES, type Voice, type VoiceParams } from './data'

export function Slider(props: {
  label: string
  value: number
  min?: number
  max?: number
  unit?: string
  onChange: (v: number) => void
}): React.JSX.Element {
  const min = props.min ?? 0
  const max = props.max ?? 100
  return (
    <label className="slider">
      <span className="slider-head">
        <span>{props.label}</span>
        <b>
          {props.value}
          {props.unit ?? ''}
        </b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={props.value}
        style={{ ['--pct' as string]: `${((props.value - min) / (max - min)) * 100}%` }}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
    </label>
  )
}

const ICONS = ['✨', '🎭', '🤖', '👻', '👽', '🎧', '📞', '🔊', '🦄', '🔥']
const BASES = VOICES.filter((v) => !v.ai)

function TunedVoiceForm(props: { onCreated: (v: Voice) => void }): React.JSX.Element {
  const [name, setName] = useState('')
  const [icon, setIcon] = useState(ICONS[0])
  const [baseId, setBaseId] = useState('original')
  const [params, setParams] = useState<VoiceParams>(BASES.find((v) => v.id === 'original')!.params)

  const base = BASES.find((v) => v.id === baseId) ?? BASES[0]
  const up =
    (k: keyof VoiceParams) =>
    (v: number): void =>
      setParams((p) => ({ ...p, [k]: v }))

  const submit = (): void => {
    if (!name.trim()) return
    props.onCreated({
      id: `custom-${crypto.randomUUID()}`,
      name: name.trim(),
      emoji: icon,
      hue: base.hue,
      category: '我的',
      params,
      custom: true
    })
  }

  return (
    <form
      className="cv-form"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="cv-head">
        <span className="cv-avatar static">
          <span>{icon}</span>
        </span>
        <input
          className="cv-name"
          placeholder={t('给声音起个名字')}
          maxLength={20}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="cv-label">{t('图标')}</div>
      <div className="cv-icons">
        {ICONS.map((i) => (
          <button
            key={i}
            type="button"
            className={i === icon ? 'on' : ''}
            onClick={() => setIcon(i)}
          >
            {i}
          </button>
        ))}
      </div>

      <label className="cv-label" htmlFor="cv-base">
        {t('以此为起点')}
      </label>
      <select
        id="cv-base"
        className="cv-select"
        value={baseId}
        onChange={(e) => {
          setBaseId(e.target.value)
          setParams(BASES.find((v) => v.id === e.target.value)!.params)
        }}
      >
        {BASES.map((v) => (
          <option key={v.id} value={v.id}>
            {t(v.name)}
          </option>
        ))}
      </select>

      <div className="cv-sliders">
        <Slider label={t('音调')} value={params.pitch} min={-12} max={12} onChange={up('pitch')} />
        <Slider
          label={t('音色（男 ↔ 女）')}
          value={params.formant}
          min={-100}
          max={100}
          onChange={up('formant')}
        />
        <Slider label={t('混响')} value={params.reverb} onChange={up('reverb')} />
        <Slider label={t('回声')} value={params.echo} onChange={up('echo')} />
        <Slider label={t('失真')} value={params.distortion} onChange={up('distortion')} />
        <Slider label={t('环调')} value={params.ring ?? 0} onChange={up('ring')} />
        <Slider label={t('合唱')} value={params.chorus ?? 0} onChange={up('chorus')} />
        <Slider label={t('颤音')} value={params.tremolo ?? 0} onChange={up('tremolo')} />
        <Slider label={t('电话声')} value={params.phone ?? 0} onChange={up('phone')} />
      </div>
      <p className="cv-note">{t('保存后会自动选中，对着麦克风说话即可试听，之后还能继续微调。')}</p>
      <button type="submit" className="sfx-submit" disabled={!name.trim()}>
        {t('保存并使用')}
      </button>
    </form>
  )
}

export function CreateVoicePage(props: {
  onNeedKey: () => void
  onCreated: (v: Voice) => void
}): React.JSX.Element {
  const [mode, setMode] = useState<'ai' | 'tuned'>('ai')

  return (
    <div className="cv-page">
      <div className="cv-top">
        <h2>{t('创建我的声音')}</h2>
      </div>

      <div className="cv-modes">
        <button
          type="button"
          className={`cv-mode ${mode === 'ai' ? 'on' : ''}`}
          onClick={() => setMode('ai')}
        >
          <span className="cv-mode-ico">🎙️</span>
          <b>{t('AI 声音')}</b>
          <span>{t('上传一段录音，克隆出专属音色')}</span>
        </button>
        <button
          type="button"
          className={`cv-mode ${mode === 'tuned' ? 'on' : ''}`}
          onClick={() => setMode('tuned')}
        >
          <span className="cv-mode-ico">🎛️</span>
          <b>{t('调制声音')}</b>
          <span>{t('调整音调、音色和各种效果，保存为预设')}</span>
        </button>
      </div>

      {mode === 'ai' ? (
        <AiVoiceForm
          onNeedKey={props.onNeedKey}
          onCreated={(id, name, avatar) =>
            props.onCreated({
              id: `ai-custom-${id}`,
              name,
              emoji: '🎙️',
              avatar: avatar || undefined,
              hue: 160,
              category: 'AI',
              params: { pitch: 0, formant: 0, reverb: 0, echo: 0, distortion: 0 },
              custom: true,
              ai: `custom:${id}`
            })
          }
        />
      ) : (
        <TunedVoiceForm onCreated={props.onCreated} />
      )}
    </div>
  )
}
