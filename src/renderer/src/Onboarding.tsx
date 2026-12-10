import { useEffect, useRef, useState } from 'react'
import logo from './assets/logo.png'
import { t } from './i18n'

interface Dev {
  name: string
  isInput: boolean
  isDefault: boolean
}

const HEADPHONE =
  /headphone|headset|earphone|earbud|airpods|buds|耳机|耳麦|bluetooth|蓝牙|hands-free/i
const SKIP_KEY = 'fv-skip-guide'

export const shouldShowGuide = (): boolean => localStorage.getItem(SKIP_KEY) !== '1'

// 用麦克风实时电平给用户反馈，引擎此时尚未启动，不会占用设备冲突
function useMicLevel(device: string, on: boolean): number {
  const [level, setLevel] = useState(0)
  useEffect(() => {
    if (!on) return
    let stop = false
    let stream: MediaStream | undefined
    let ctx: AudioContext | undefined
    let raf = 0
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const list = await navigator.mediaDevices.enumerateDevices()
        const id = device
          ? list.find((d) => d.kind === 'audioinput' && d.label.includes(device))?.deviceId
          : undefined
        if (id) {
          stream.getTracks().forEach((tr) => tr.stop())
          stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id } } })
        }
        if (stop) return stream.getTracks().forEach((tr) => tr.stop())
        ctx = new AudioContext()
        const an = ctx.createAnalyser()
        an.fftSize = 512
        ctx.createMediaStreamSource(stream).connect(an)
        const buf = new Float32Array(an.fftSize)
        const tick = (): void => {
          an.getFloatTimeDomainData(buf)
          let p = 0
          for (const v of buf) p = Math.max(p, Math.abs(v))
          setLevel((o) => Math.max(Math.min(1, p * 2.2), o * 0.85))
          raf = requestAnimationFrame(tick)
        }
        tick()
      } catch {
        setLevel(0)
      }
    })()
    return () => {
      stop = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((tr) => tr.stop())
      void ctx?.close()
    }
  }, [device, on])
  return level
}

type SinkCtx = AudioContext & { setSinkId?: (id: string) => Promise<void> }

// 按设备名把声音送到所选输出，找不到就用系统默认
async function outputCtx(name: string): Promise<AudioContext> {
  const ctx: SinkCtx = new AudioContext()
  if (name) {
    const list = await navigator.mediaDevices.enumerateDevices()
    const out = list.find((d) => d.kind === 'audiooutput' && d.label.includes(name))
    if (out) await ctx.setSinkId?.(out.deviceId).catch(() => undefined)
  }
  return ctx
}

async function playChime(output: string): Promise<void> {
  const ctx = await outputCtx(output)
  const now = ctx.currentTime
  ;[523.25, 659.25, 783.99].forEach((f, i) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f
    g.gain.setValueAtTime(0, now + i * 0.28)
    g.gain.linearRampToValueAtTime(0.25, now + i * 0.28 + 0.03)
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.28 + 0.7)
    o.connect(g).connect(ctx.destination)
    o.start(now + i * 0.28)
    o.stop(now + i * 0.28 + 0.75)
  })
  await new Promise((r) => setTimeout(r, 1700))
  void ctx.close()
}

async function recordAndPlay(
  input: string,
  output: string,
  phase: (p: string) => void
): Promise<void> {
  let stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const list = await navigator.mediaDevices.enumerateDevices()
  const id = input
    ? list.find((d) => d.kind === 'audioinput' && d.label.includes(input))?.deviceId
    : undefined
  if (id) {
    stream.getTracks().forEach((tr) => tr.stop())
    stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id } } })
  }
  const rec = new MediaRecorder(stream)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => chunks.push(e.data)
  const done = new Promise<void>((r) => (rec.onstop = () => r()))
  phase('rec')
  rec.start()
  await new Promise((r) => setTimeout(r, 3000))
  rec.stop()
  await done
  stream.getTracks().forEach((tr) => tr.stop())
  phase('play')
  const ctx = await outputCtx(output)
  const buf = await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer())
  const src = ctx.createBufferSource()
  src.buffer = buf
  src.connect(ctx.destination)
  const ended = new Promise<void>((r) => (src.onended = () => r()))
  src.start()
  await ended
  void ctx.close()
}

const Speaker = (): React.JSX.Element => (
  <svg
    className="spk"
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" fillOpacity="0.25" />
    <path className="w1" d="M15.2 9.3a3.8 3.8 0 0 1 0 5.4" />
    <path className="w2" d="M17.8 6.8a7.4 7.4 0 0 1 0 10.4" />
    <path className="w3" d="M20.4 4.4a10.8 10.8 0 0 1 0 15.2" />
  </svg>
)

const Defs = ({ id }: { id: string }): React.JSX.Element => (
  <defs>
    <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#2b4f8f" />
      <stop offset="1" stopColor="#0b1733" />
    </linearGradient>
    <linearGradient id={`${id}-glow`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#6ff3ff" />
      <stop offset="1" stopColor="#2effa8" />
    </linearGradient>
  </defs>
)

function HeadphonesArt(): React.JSX.Element {
  const cup = (x: number, flip: boolean): React.JSX.Element => (
    <g transform={flip ? 'translate(240 0) scale(-1 1)' : undefined}>
      <rect
        x={x}
        y="112"
        width="46"
        height="92"
        rx="22"
        fill="url(#hp-body)"
        stroke="url(#hp-glow)"
        strokeWidth="3"
      />
      <rect
        x={x + 30}
        y="124"
        width="20"
        height="68"
        rx="10"
        fill="#0a1430"
        stroke="url(#hp-glow)"
        strokeWidth="2"
        opacity=".9"
      />
      <circle cx={x + 18} cy="158" r="10" fill="none" stroke="url(#hp-glow)" strokeWidth="2.5" />
      <circle cx={x + 18} cy="158" r="3.5" fill="url(#hp-glow)" />
      <path d="M18 132Q4 158 18 184" className="wave" stroke="url(#hp-glow)" strokeWidth="3.5" />
      <path d="M6 118Q-14 158 6 198" className="wave w2" stroke="url(#hp-glow)" strokeWidth="3.5" />
    </g>
  )
  return (
    <svg className="main" viewBox="-20 10 280 210" fill="none" strokeLinecap="round">
      <Defs id="hp" />
      <path d="M44 136C44 62 80 30 120 30s76 32 76 106" stroke="url(#hp-glow)" strokeWidth="14" />
      <path
        d="M60 134C60 72 88 46 120 46s60 26 60 88"
        stroke="#0b1733"
        strokeWidth="6"
        opacity=".55"
      />
      {cup(26, false)}
      {cup(26, true)}
      <path d="M52 124v-6M188 124v-6" stroke="#ffffff" strokeWidth="3" opacity=".35" />
      <ellipse cx="120" cy="206" rx="70" ry="5" fill="#6ff3ff" opacity=".12" />
    </svg>
  )
}

function MicArt(): React.JSX.Element {
  return (
    <svg className="main" viewBox="0 20 240 190" fill="none" strokeLinecap="round">
      <Defs id="mc" />
      <rect
        x="86"
        y="30"
        width="68"
        height="112"
        rx="34"
        fill="url(#mc-body)"
        stroke="url(#mc-glow)"
        strokeWidth="4"
      />
      <path
        d="M100 62h40M100 82h40M100 102h40M104 122h32"
        stroke="url(#mc-glow)"
        strokeWidth="3"
        opacity=".55"
      />
      <path d="M58 112a62 62 0 0 0 124 0" stroke="url(#mc-glow)" strokeWidth="6" />
      <path d="M120 174v26M88 202h64" stroke="url(#mc-glow)" strokeWidth="6" />
    </svg>
  )
}

export function Onboarding({
  inputs,
  outputs,
  inputDevice,
  outputDevice,
  onInput,
  onOutput,
  onClose
}: {
  inputs: Dev[]
  outputs: Dev[]
  inputDevice: string
  outputDevice: string
  onInput: (name: string) => void
  onOutput: (name: string) => void
  onClose: () => void
}): React.JSX.Element {
  const [step, setStep] = useState(0)
  const [never, setNever] = useState(false)
  const [test, setTest] = useState('')
  const [testErr, setTestErr] = useState(false)
  const runTest = async (fn: () => Promise<void>): Promise<void> => {
    if (test) return
    setTestErr(false)
    setTest('busy')
    try {
      await fn()
    } catch {
      setTestErr(true)
    }
    setTest('')
  }
  const level = useMicLevel(inputDevice, step === 1)
  const heard = useRef(false)
  if (level > 0.08) heard.current = true

  const outName = outputDevice || outputs.find((d) => d.isDefault)?.name || ''
  const isPhones = HEADPHONE.test(outName)

  const finish = (done = false): void => {
    if (done || never) localStorage.setItem(SKIP_KEY, '1')
    onClose()
  }

  return (
    <div className="guide">
      <div className="guide-art" style={{ '--lv': level } as React.CSSProperties}>
        <div className="guide-brand">
          <img src={logo} alt="" />
          FineVoice
        </div>
        <div className="guide-stage" key={step}>
          <i className="guide-orbit" />
          <i className="guide-orbit rev" />
          <i className="guide-ring" />
          <i className="guide-ring" />
          <i className="guide-ring" />
          <i className="guide-core" />
          {step === 0 ? <HeadphonesArt /> : <MicArt />}
          {Array.from({ length: 10 }, (_, i) => (
            <b
              key={i}
              className="guide-spark"
              style={{
                left: `${12 + ((i * 37) % 76)}%`,
                animationDelay: `${(i * 0.7) % 5}s`,
                animationDuration: `${5 + (i % 4)}s`
              }}
            />
          ))}
        </div>{' '}
      </div>

      <div
        className="guide-main"
        key={step}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
          e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
        }}
      >
        <div className="guide-step">
          STEP <b>{step + 1}</b> / 2
        </div>
        {step === 0 ? (
          <>
            <h1>{t('戴上耳机')}</h1>
            <label className="guide-field">
              <span>{t('输出（耳机）')}</span>
              <select value={outputDevice} onChange={(e) => onOutput(e.target.value)}>
                <option value="">{t('系统默认')}</option>
                {outputs.map((d) => (
                  <option key={d.name}>{d.name}</option>
                ))}
              </select>
            </label>
            <div className={`guide-tip ${isPhones ? 'ok' : ''}`}>
              {isPhones
                ? t('已识别为耳机，可以继续。')
                : t('当前输出看起来不是耳机，请在上方选择你的耳机。')}
            </div>
            <div className="guide-test">
              <button
                className={test ? 'on' : ''}
                disabled={!!test}
                onClick={() => void runTest(() => playChime(outputDevice))}
              >
                <Speaker />
                {test ? t('正在播放…') : t('试听提示音')}
              </button>
              {testErr && <span className="err">{t('测试失败，请检查设备')}</span>}
            </div>
          </>
        ) : (
          <>
            <h1>{t('设置麦克风')}</h1>
            <p className="guide-sub">{t('选择你的麦克风，然后说几句话，看下面的电平是否跳动。')}</p>
            <label className="guide-field">
              <span>{t('输入（麦克风）')}</span>
              <select value={inputDevice} onChange={(e) => onInput(e.target.value)}>
                <option value="">{t('系统默认')}</option>
                {inputs.map((d) => (
                  <option key={d.name}>{d.name}</option>
                ))}
              </select>
            </label>
            <div className="guide-meter">
              <i style={{ width: `${Math.round(level * 100)}%` }} />
            </div>
            <div className={`guide-tip ${heard.current ? 'ok' : ''}`}>
              {heard.current ? t('能听到你的声音，麦克风正常。') : t('正在聆听…请对着麦克风说话。')}
            </div>
            <div className="guide-test">
              <button
                className={test ? 'on' : ''}
                disabled={!!test}
                onClick={() =>
                  void runTest(() => recordAndPlay(inputDevice, outputDevice, setTest))
                }
              >
                <Speaker />
                {test === 'rec'
                  ? t('录音中…')
                  : test === 'play'
                    ? t('回放中…')
                    : t('录音试听（3 秒）')}
              </button>
              {testErr && <span className="err">{t('测试失败，请检查设备')}</span>}
            </div>
          </>
        )}

        <div className="guide-actions">
          {step === 1 && <button onClick={() => setStep(0)}>{t('上一步')}</button>}
          <button className="primary" onClick={() => (step === 0 ? setStep(1) : finish(true))}>
            {step === 0 ? t('下一步') : t('开始使用')}
          </button>
        </div>
        <label className="guide-never">
          <input type="checkbox" checked={never} onChange={(e) => setNever(e.target.checked)} />
          {t('启动时不再显示')}
        </label>
        <button className="guide-skip" onClick={() => finish()}>
          {t('跳过')}
        </button>
      </div>
    </div>
  )
}
