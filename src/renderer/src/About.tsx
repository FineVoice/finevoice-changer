import { useEffect, useState } from 'react'
import logo from './assets/logo.png'
import { SOCIALS } from './socials'
import { t } from './i18n'
import { newer, type AppUpdate } from './update'
import { UpdateButton } from './UpdateButton'

const FEATURES = [
  ['🎙️', '实时变声', '低延迟处理麦克风声音，游戏与语音聊天通用'],
  ['🎛️', '音效板', '一键播放音效，支持 AI 生成与自定义快捷键'],
  ['📁', '文件变声', '本地模型处理音频文件，也可接入在线服务'],
  ['🔓', '完全免费，开源', '没有订阅和功能限制，代码公开可查']
]

const INVADER = [
  '00100000100',
  '00010001000',
  '00111111100',
  '01101110110',
  '11111111111',
  '10111111101',
  '10100000101',
  '00011011000'
]
const HEART = ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000']

const STROKES: Record<string, React.JSX.Element> = {
  pad: (
    <>
      <path d="M6 8h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5.2 2L15 15H9l-1.8 2A3 3 0 0 1 2 15v-3a4 4 0 0 1 4-4z" />
      <path d="M7 10.5v3M5.5 12h3" />
      <circle cx="16" cy="11" r="0.8" />
      <circle cx="18.2" cy="13" r="0.8" />
    </>
  ),
  stick: (
    <>
      <path d="M5 20h14v-3H5z" />
      <path d="M12 17V9" />
      <circle cx="12" cy="6" r="3" />
    </>
  ),
  dice: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <circle cx="9" cy="9" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="15" cy="15" r="1" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6M10 17h4" />
    </>
  ),
  headset: (
    <>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1zM17 19c0 1.5-2 2-4 2" />
    </>
  )
}

// [图标, left%, top%, 尺寸px, 旋转角, 颜色 hue, 动画延迟 s]
const SPRITES: [string, number, number, number, number, number, number][] = [
  ['pad', 4, 6, 74, -14, 185, 0],
  ['invader', 82, 4, 64, 8, 290, 1.2],
  ['trophy', 90, 34, 56, 12, 185, 2.1],
  ['stick', 2, 38, 58, -10, 290, 0.6],
  ['heart', 12, 62, 46, -8, 340, 1.7],
  ['dice', 84, 66, 54, 16, 290, 0.3],
  ['headset', 5, 84, 62, 10, 185, 2.4],
  ['invader', 70, 88, 48, -6, 185, 1]
]

export function GameBackdrop(): React.JSX.Element {
  return (
    <div className="about-bg" aria-hidden>
      {SPRITES.map(([kind, x, y, size, rot, hue, delay], i) => {
        const pixels = kind === 'invader' ? INVADER : kind === 'heart' ? HEART : null
        return (
          <svg
            key={i}
            className="about-sprite"
            viewBox={pixels ? `0 0 ${pixels[0].length} ${pixels.length}` : '0 0 24 24'}
            width={size}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              color: `hsl(${hue} 90% 65%)`,
              rotate: `${rot}deg`,
              animationDelay: `${delay}s`
            }}
            fill={pixels ? 'currentColor' : 'none'}
            stroke={pixels ? 'none' : 'currentColor'}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {pixels
              ? pixels.flatMap((row, r) =>
                  [...row].map((c, k) =>
                    c === '1' ? <rect key={`${r}-${k}`} x={k} y={r} width="1" height="1" /> : null
                  )
                )
              : STROKES[kind]}
          </svg>
        )
      })}
    </div>
  )
}

export function About({ say }: { say: (msg: string, ms?: number) => void }): React.JSX.Element {
  const [version, setVersion] = useState('')
  const [checking, setChecking] = useState(false)
  const [found, setFound] = useState<AppUpdate | null>(null)

  useEffect(() => {
    void window.api.appVersion().then(setVersion)
  }, [])

  const check = async (): Promise<void> => {
    if (checking) return
    setChecking(true)
    const u = await window.api.clientLatestUpdate()
    setChecking(false)
    if (u === undefined) return say(t('检查更新失败，请稍后重试'), 2500)
    if (u && newer(u.version, version)) setFound(u)
    else {
      setFound(null)
      say(t('已是最新版本'), 2000)
    }
  }

  return (
    <div className="about">
      <div className="about-hero">
        <img src={logo} alt="" />
        <h2>FineVoice Changer</h2>
        <p>{t('完全免费并开源的实时变声器')}</p>
        <span className="about-ver">{t('版本 {v}', { v: version || '—' })}</span>
      </div>

      <section className="set-card about-update">
        <div>
          <h3>{t('软件更新')}</h3>
          <p className="hint">
            {found
              ? t('发现新版本 {v}', { v: found.version })
              : t('当前版本 {v}', { v: version || '—' })}
          </p>
        </div>
        {found ? (
          <UpdateButton className="about-btn" link={found.link_url} say={say} />
        ) : (
          <button className="about-btn" disabled={checking} onClick={() => void check()}>
            {checking ? t('检查中…') : t('检查更新')}
          </button>
        )}
      </section>

      <section className="set-card">
        <h3>{t('关于我们')}</h3>
        <ul className="about-list">
          {FEATURES.map(([icon, title, desc]) => (
            <li key={title}>
              <b>{icon}</b>
              <span>
                <strong>{t(title)}</strong>
                <small>{t(desc)}</small>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="set-card">
        <h3>{t('关注我们')}</h3>
        <div className="about-socials">
          {SOCIALS.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noreferrer"
              title={s.name}
              aria-label={s.name}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d={s.path} />
              </svg>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}
