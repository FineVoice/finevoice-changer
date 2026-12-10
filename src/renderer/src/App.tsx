import { useCallback, useEffect, useRef, useState } from 'react'
import logo from './assets/logo.png'
import { Face } from './CustomVoice'
import { CreateVoicePage, Slider } from './CreateVoice'
import { LANGUAGES, defaultLang, setLang, t, type Lang } from './i18n'
import { FileVoice } from './FileVoice'
import { About, GameBackdrop } from './About'
import { Models } from './Models'
import { Onboarding, shouldShowGuide } from './Onboarding'
import { WindowFrame } from './WindowFrame'
import { newer, openLink, type AppUpdate, type SiteNotice } from './update'
import { UpdateButton } from './UpdateButton'
import {
  CATEGORIES,
  PADS,
  SOUND_CATEGORIES,
  VOICES,
  type Pad,
  type Voice,
  type VoiceParams
} from './data'

type Latency = 'low' | 'balanced' | 'stable'
type Device = { name: string; isInput: boolean; isDefault: boolean }
type View = 'voices' | 'create' | 'sounds' | 'files' | 'models' | 'shortcuts' | 'settings' | 'about'

const SFX_EXAMPLES = [
  '雷雨交加，远处有雷声',
  '8-bit 游戏升级音效',
  '科幻激光枪发射',
  '电影感低音重击',
  '观众欢呼鼓掌',
  '玻璃杯打碎'
]
type SfxItem = Awaited<ReturnType<typeof window.api.sfxList>>[number]
type AuthUser = NonNullable<Awaited<ReturnType<typeof window.api.authStatus>>>

const TOOL_ICON = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const
}

// 小键盘 0-9、Del、Enter 共 12 个键，按 e.code 识别，与 NumLock 状态无关
const SLOT_KEYS: [string, string][] = [
  ...Array.from({ length: 9 }, (_, i): [string, string] => [`Numpad${i + 1}`, String(i + 1)]),
  ['Numpad0', '0'],
  ['NumpadDecimal', 'Del'],
  ['NumpadEnter', 'Enter']
]
const SLOTS = SLOT_KEYS.length
// 对应 Electron 加速器的键名
const SLOT_ACCEL = [
  ...Array.from({ length: 9 }, (_, i) => `num${i + 1}`),
  'num0',
  'numdec',
  'Enter'
]
const slotLabel = (i: number): string => SLOT_KEYS[i]?.[1] ?? String(i + 1)

const ICON = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const
}

interface Settings {
  live: boolean
  muted: boolean
  hearMyself: boolean
  virtualMic: boolean
  globalKeys: boolean
  globalMod: string
  noiseReduction: boolean
  inputDevice: string
  outputDevice: string
  inputGain: number
  outputVolume: number
  hearVolume: number
  latency: Latency
  voiceId: string
  customVoices: Voice[]
  tweaks: Record<string, VoiceParams | undefined>
  pins: string[]
  panelOpen: boolean
  padKeys: Record<string, string>
  lang: Lang
}

const DEFAULTS: Settings = {
  live: false,
  muted: false,
  hearMyself: false,
  virtualMic: false,
  globalKeys: false,
  globalMod: 'Ctrl+Alt',
  noiseReduction: true,
  inputDevice: '',
  outputDevice: '',
  inputGain: 80,
  outputVolume: 80,
  hearVolume: 60,
  latency: 'balanced',
  voiceId: 'original',
  customVoices: [],
  tweaks: {},
  pins: VOICES.slice(0, SLOTS).map((v) => v.id),
  panelOpen: true,
  padKeys: {},
  lang: defaultLang()
}

function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [s, setS] = useState<Settings>(() => {
    try {
      const saved = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('fv-settings') ?? '{}') }
      saved.pins = Array.from({ length: SLOTS }, (_, i) => saved.pins[i] ?? '')
      return saved
    } catch {
      return DEFAULTS
    }
  })
  useEffect(() => localStorage.setItem('fv-settings', JSON.stringify(s)), [s])
  return [s, (patch) => setS((prev) => ({ ...prev, ...patch }))]
}

const HEADPHONE =
  /headphone|headset|earphone|earbud|airpods|buds|耳机|耳麦|bluetooth|蓝牙|hands-free/i
const SPEAKER = /speaker|扬声器|喇叭|realtek|built-in|内置/i

function useVoiceEngine(
  active: boolean,
  s: Settings,
  params: VoiceParams,
  volume: number,
  virt: string,
  virtVolume: number,
  ai: string,
  devices: Device[],
  notify: (msg: string, ms?: number) => void
): number {
  const [level, setLevel] = useState(0)
  const running = useRef(false)
  const lastNotches = useRef(0)
  const devicesRef = useRef(devices)

  useEffect(() => {
    devicesRef.current = devices
  }, [devices])

  const push = useCallback((): void => {
    void window.api.engineSet({
      ...params,
      inputGain: s.inputGain,
      outputVolume: volume,
      virtualVolume: virtVolume,
      gate: s.noiseReduction,
      suppress: true
    })
  }, [params, s.inputGain, s.noiseReduction, volume, virtVolume])

  useEffect(() => {
    if (running.current) push()
  }, [push])

  useEffect(() => {
    if (!active) return
    let stop = false
    let timer = 0
    void window.api.engineStart(s.inputDevice, s.outputDevice, virt, ai).then((err) => {
      if (stop) return
      if (err) return notify(t('变声引擎启动失败：{err}', { err: t(err) }), 4000)
      running.current = true
      push()
      lastNotches.current = 0
      if (ai) notify(t('AI 变声约有 0.4 秒延迟，建议戴耳机'), 3000)
      const outName =
        s.outputDevice || devicesRef.current.find((d) => !d.isInput && d.isDefault)?.name || ''
      if (outName && !HEADPHONE.test(outName) && SPEAKER.test(outName)) {
        notify(t('正在使用扬声器，建议戴耳机，避免麦克风收到输出产生啸叫'), 5000)
      }
      timer = window.setInterval(() => {
        void window.api.engineStatus().then((st) => {
          if (stop) return
          setLevel(st.level)
          if (st.notches > lastNotches.current) notify(t('检测到啸叫，已自动抑制'), 2500)
          lastNotches.current = st.notches
        })
      }, 50)
    })
    return () => {
      stop = true
      running.current = false
      window.clearInterval(timer)
      void window.api.engineStop()
    }
    // push is intentionally read once at start; later changes go through the effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, s.inputDevice, s.outputDevice, virt, ai, notify])

  return active ? level : 0
}

function App(): React.JSX.Element {
  const [s, set] = useSettings()
  setLang(s.lang)
  const [devices, setDevices] = useState<Device[]>([])
  const [view, setView] = useState<View>('voices')
  const [cat, setCat] = useState('全部')
  const [soundCat, setSoundCat] = useState('全部')
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [toast, setToast] = useState('')
  const [guide, setGuide] = useState(shouldShowGuide)
  const [pop, setPop] = useState<'' | 'notice' | 'account'>('')
  const [loggingIn, setLoggingIn] = useState(false)
  const [notice, setNotice] = useState<SiteNotice | null>(null)
  const [forceUp, setForceUp] = useState<AppUpdate | null>(null)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [devMenu, setDevMenu] = useState(false)
  const [playing, setPlaying] = useState('')
  const [sfx, setSfx] = useState<SfxItem[]>([])
  const [sfxPrompt, setSfxPrompt] = useState('')
  const [sfxDur, setSfxDur] = useState(5)
  const [sfxBusy, setSfxBusy] = useState(false)
  const [sfxOpen, setSfxOpen] = useState(false)
  const [sfxTab, setSfxTab] = useState<'ai' | 'upload'>('ai')
  const [sfxCat, setSfxCat] = useState('我的')
  const [upName, setUpName] = useState('')
  const [upFile, setUpFile] = useState<{ ext: string; data: Uint8Array; name: string } | null>(null)
  const [binding, setBinding] = useState('')
  const [vcBusy, setVcBusy] = useState(false)
  const [barPeek, setBarPeek] = useState(false)
  const [pickSlot, setPickSlot] = useState(-1)
  const [kbTab, setKbTab] = useState<'voices' | 'sounds' | 'global'>('voices')
  const [kbQ, setKbQ] = useState('')
  const [kbCat, setKbCat] = useState('全部')
  const [kbOnly, setKbOnly] = useState(false)
  const [pickQ, setPickQ] = useState('')
  const sfxBuffers = useRef(new Map<string, AudioBuffer>())
  const toastTimer = useRef(0)
  const audioCtx = useRef<AudioContext | undefined>(undefined)
  const searchRef = useRef<HTMLInputElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const openSearch = (): void => {
    setSearchOpen(true)
    window.requestAnimationFrame(() => searchRef.current?.focus())
  }

  const voices = [...VOICES, ...s.customVoices]
  const byId = (id: string): Voice | undefined => voices.find((v) => v.id === id)
  const voice = byId(s.voiceId) ?? voices[0]
  const params = s.tweaks[voice.id] ?? voice.params
  const modified = !!s.tweaks[voice.id]
  const setParams = (p: VoiceParams): void => set({ tweaks: { ...s.tweaks, [voice.id]: p } })
  const up = (k: keyof VoiceParams) => (v: number) => setParams({ ...params, [k]: v })
  const slotOf = (id: string): number => s.pins.indexOf(id)

  const shown = voices.filter(
    (v) =>
      (cat === '全部' || v.category === cat || (cat === '我的' && v.custom)) &&
      (!query || t(v.name).includes(query))
  )

  useEffect(() => {
    void window.api.authStatus().then(setUser)
  }, [])

  useEffect(() => {
    const load = (): void => void window.api.clientNotice(s.lang).then(setNotice)
    load()
    const timer = window.setInterval(load, 60000)
    return () => window.clearInterval(timer)
  }, [s.lang])

  useEffect(() => {
    void Promise.all([window.api.clientLatestUpdate(), window.api.appVersion()]).then(([u, v]) => {
      if (u?.force_update && newer(u.version, v)) setForceUp(u)
    })
  }, [])

  const login = async (): Promise<void> => {
    if (loggingIn) return
    setLoggingIn(true)
    say(t('请在浏览器中完成登录'))
    const r = await window.api.authLogin()
    setLoggingIn(false)
    if (r.user) {
      setUser(r.user)
      say(t('已登录：{name}', { name: r.user.name || r.user.email }))
    } else if (r.error) say(t(r.error))
  }
  const logout = async (): Promise<void> => {
    const r = await window.api.authLogout()
    setUser(null)
    setPop('')
    if (r.error) say(t(r.error), 4000)
    else say(t('已退出登录'))
  }

  useEffect(() => {
    void window.api.sfxList().then(setSfx)
  }, [])

  useEffect(() => setBarPeek(false), [view])

  const isMac = navigator.userAgent.includes('Mac')
  const [maxed, setMaxed] = useState(false)

  useEffect(() => {
    if (!pop) return
    const close = (e: MouseEvent): void => {
      if (!(e.target as Element).closest('.top-actions')) setPop('')
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [pop])

  useEffect(() => {
    window.api
      .listDevices()
      .then(setDevices)
      .catch(() => setDevices([]))
  }, [])

  const say = useCallback((msg: string, ms = 1400) => {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), ms)
  }, [])

  const cable = devices.find((d) => !d.isInput && /^cable input/i.test(d.name))?.name ?? ''
  const virt = s.virtualMic ? cable : ''
  const vcPending = !cable && localStorage.getItem('fv-vc-pending') === '1'
  if (cable && localStorage.getItem('fv-vc-pending')) localStorage.removeItem('fv-vc-pending')

  // First use installs the driver; the user restarts the PC themselves.
  const toggleVirtual = (): void => {
    if (cable) return set({ virtualMic: !s.virtualMic })
    if (vcBusy) return
    if (vcPending) return say(t('驱动已安装，请手动重启电脑后生效'), 4000)
    setVcBusy(true)
    say(t('正在从 VB-Audio 官网下载…'), 3000)
    void window.api.vcableInstall().then((err) => {
      setVcBusy(false)
      if (!err) {
        localStorage.setItem('fv-vc-pending', '1')
        set({ virtualMic: true })
      }
      say(err ? t(err) : t('安装程序已启动，安装完成后重启电脑'), 5000)
    })
  }

  const level = useVoiceEngine(
    !s.muted && (s.live || s.hearMyself),
    s,
    params,
    virt ? (s.hearMyself ? s.hearVolume : 0) : s.live ? s.outputVolume : s.hearVolume,
    virt,
    s.live ? s.outputVolume : 0,
    voice.ai ?? '',
    devices,
    say
  )

  const pick = (v: Voice): void => {
    set({ voiceId: v.id })
  }
  const step = (dir: 1 | -1): void => {
    const i = voices.findIndex((v) => v.id === voice.id)
    pick(voices[(i + dir + voices.length) % voices.length])
  }
  const toggleLive = (): void => {
    set({ live: !s.live })
    say(t(s.live ? '已暂停' : '变声已开启'))
  }
  const toggleMute = (): void => {
    set({ muted: !s.muted })
    say(t(s.muted ? '麦克风已开启' : '麦克风已静音'))
  }
  const togglePin = (): void => {
    const i = slotOf(voice.id)
    const pins = [...s.pins]
    if (i >= 0) {
      pins[i] = ''
      say(t('已从快捷栏移除'))
    } else {
      const empty = pins.indexOf('')
      pins[empty >= 0 ? empty : SLOTS - 1] = voice.id
      say(t('已固定到小键盘 {slot}', { slot: slotLabel(empty >= 0 ? empty : SLOTS - 1) }))
    }
    set({ pins })
  }

  const getCtx = (): AudioContext => {
    const ctx = (audioCtx.current ??= new AudioContext())
    if (ctx.state !== 'running') void ctx.resume()
    // 把提示音送到设置里选择的输出设备
    if (s.outputDevice) {
      void navigator.mediaDevices.enumerateDevices().then((list) => {
        const out = list.find((d) => d.kind === 'audiooutput' && d.label.includes(s.outputDevice))
        const c = ctx as AudioContext & {
          sinkId?: unknown
          setSinkId?: (id: string) => Promise<void>
        }
        if (out && c.sinkId !== out.deviceId) void c.setSinkId?.(out.deviceId)
      })
    }
    return ctx
  }

  const activeSfx = useRef(new Map<string, AudioBufferSourceNode>())
  const stopSfx = (id: string): void => {
    const src = activeSfx.current.get(id)
    activeSfx.current.delete(id)
    try {
      src?.stop()
    } catch {
      /* 已结束 */
    }
    setPlaying((p) => (p === id ? '' : p))
  }

  const playSfx = async (item: SfxItem): Promise<void> => {
    if (activeSfx.current.has(item.id)) return stopSfx(item.id)
    const ctx = getCtx()
    let buf = sfxBuffers.current.get(item.id)
    if (!buf) {
      const bytes = await window.api.sfxRead(item.id)
      if (!bytes) return say(t('音效文件丢失'))
      try {
        buf = await ctx.decodeAudioData(bytes.slice().buffer)
      } catch {
        return say(t('音效无法播放'))
      }
      sfxBuffers.current.set(item.id, buf)
    }
    const src = ctx.createBufferSource()
    const gain = ctx.createGain()
    gain.gain.value = s.outputVolume / 100
    src.buffer = buf
    src.connect(gain).connect(ctx.destination)
    src.start()
    activeSfx.current.set(item.id, src)
    setPlaying(item.id)
    src.onended = () => {
      if (activeSfx.current.get(item.id) === src) activeSfx.current.delete(item.id)
      setPlaying((p) => (p === item.id ? '' : p))
    }
  }

  const generateSfx = async (): Promise<void> => {
    if (!user) return void login()
    if (!sfxPrompt.trim() || sfxBusy) return
    setSfxBusy(true)
    const r = await window.api.sfxGenerate(sfxPrompt, sfxDur, sfxCat)
    setSfxBusy(false)
    if (r.needKey) {
      setSfxOpen(false)
      setUser(null)
    }
    if (r.error || !r.item) return say(t(r.error || '生成失败'), 2600)
    setSfx((l) => [r.item!, ...l])
    setSoundCat(r.item.category ?? sfxCat)
    setSfxOpen(false)
    setSfxPrompt('')
    say(t('音效已生成'))
    void playSfx(r.item)
  }

  const pickSfxFile = async (file: File | undefined): Promise<void> => {
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!['mp3', 'wav', 'ogg'].includes(ext)) return say(t('仅支持 MP3 / WAV / OGG 文件'), 2600)
    if (file.size > 5 * 1024 * 1024) return say(t('文件不能超过 5 MB'), 2600)
    const data = new Uint8Array(await file.arrayBuffer())
    try {
      const buf = await getCtx().decodeAudioData(data.slice().buffer)
      if (buf.duration > 15) return say(t('音频不能超过 15 秒'), 2600)
    } catch {
      return say(t('音效无法播放'), 2600)
    }
    const base = file.name.replace(/\.[^.]+$/, '')
    setUpFile({ ext, data, name: file.name })
    if (!upName.trim()) setUpName(base.slice(0, 12))
  }

  const importSfx = async (): Promise<void> => {
    if (!upFile || sfxBusy) return
    const r = await window.api.sfxImport(upName, upFile.ext, upFile.data, sfxCat)
    if (r.error || !r.item) return say(t(r.error || '添加失败'), 2600)
    setSfx((l) => [r.item!, ...l])
    setSoundCat(r.item.category ?? sfxCat)
    setSfxOpen(false)
    setUpFile(null)
    setUpName('')
    say(t('音效已添加'))
  }

  const removeSfx = (id: string): void => {
    stopSfx(id)
    void window.api.sfxDelete(id)
    sfxBuffers.current.delete(id)
    setSfx((l) => l.filter((i) => i.id !== id))
  }

  const playPad = (pad: Pad): void => {
    const ctx = getCtx()
    const now = ctx.currentTime
    const dur = pad.dur ?? 0.4
    const gain = ctx.createGain()
    gain.gain.setValueAtTime((s.outputVolume / 100) * 0.3 * (pad.vol ?? 1), now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur)
    gain.connect(ctx.destination)
    if (pad.noise) {
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate)
      const d = buf.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = buf
      const filt = ctx.createBiquadFilter()
      filt.type = pad.noise === 'high' ? 'highpass' : 'lowpass'
      filt.frequency.value = pad.freq
      src.connect(filt).connect(gain)
      src.start()
    } else {
      const osc = ctx.createOscillator()
      osc.type = pad.wave ?? 'sine'
      osc.frequency.setValueAtTime(pad.freq, now)
      if (pad.f1) osc.frequency.exponentialRampToValueAtTime(pad.f1, now + dur)
      osc.connect(gain)
      osc.start()
      osc.stop(now + dur)
    }
    setPlaying(pad.id)
    window.setTimeout(() => setPlaying(''), 200)
  }

  const saveVoice = (): void => {
    const name = saveName.trim()
    if (!name) return
    const v: Voice = {
      id: `custom-${crypto.randomUUID()}`,
      name,
      emoji: '✨',
      hue: voice.hue,
      category: '我的',
      params,
      custom: true
    }
    set({ customVoices: [...s.customVoices, v], voiceId: v.id })
    setSaving(false)
    setSaveName('')
    say(t('已保存：{name}', { name }))
  }

  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {})
  const padKey = (id: string, def = ''): string => s.padKeys[id] ?? def
  const keyCap = (id: string, def = ''): React.JSX.Element => {
    const k = padKey(id, def)
    return (
      <kbd
        className={`kb-cap ${binding === id ? 'binding' : ''} ${k ? '' : 'empty'}`}
        title={t('点击设置快捷键')}
        onClick={() => setBinding(binding === id ? '' : id)}
      >
        {binding === id ? t('按键…') : k.toUpperCase() || '＋'}
      </kbd>
    )
  }
  const bindKey = (e: KeyboardEvent): void => {
    e.preventDefault()
    const id = binding
    setBinding('')
    if (e.key === 'Escape') return
    if (e.key === 'Backspace' || e.key === 'Delete') {
      set({ padKeys: { ...s.padKeys, [id]: '' } })
      return say(t('快捷键已清除'))
    }
    const k = e.key.toLowerCase()
    const reserved = ['m', 'h', 't', 'f'].includes(k) || SLOT_KEYS.some(([c]) => c === e.code)
    if (k.length !== 1 || k === ' ' || reserved) return say(t('该按键已被占用，请换一个'))
    const next = { ...s.padKeys }
    for (const p of PADS) if (padKey(p.id, p.key) === k) next[p.id] = ''
    for (const i of sfx) if (padKey(i.id) === k) next[i.id] = ''
    for (const v of voices) if (padKey(`voice:${v.id}`) === k) next[`voice:${v.id}`] = ''
    next[id] = k
    set({ padKeys: next })
    say(t('快捷键已设为 {key}', { key: k.toUpperCase() }))
  }
  useEffect(() => {
    keyHandler.current = (e) => {
      if (binding) return bindKey(e)
      const t = e.target
      if (t instanceof HTMLInputElement && t.type !== 'range') {
        if (e.key === 'Escape') t.blur()
        return
      }
      if (t instanceof HTMLSelectElement) return
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault()
        return openSearch()
      }
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
      if (e.code === 'Space') {
        e.preventDefault()
        return toggleLive()
      }
      if (e.key === 'm') return toggleMute()
      if (e.key === 'h') return set({ hearMyself: !s.hearMyself })
      if (e.key === 't') return set({ panelOpen: !s.panelOpen })
      if (e.key === 'ArrowRight') return step(1)
      if (e.key === 'ArrowLeft') return step(-1)
      if (e.key === 'Tab') {
        e.preventDefault()
        return setView(view === 'voices' ? 'sounds' : 'voices')
      }
      const slot = SLOT_KEYS.findIndex(([c]) => c === e.code)
      if (slot >= 0) {
        e.preventDefault()
        const v = byId(s.pins[slot])
        if (v) pick(v)
        return
      }
      const k = e.key.toLowerCase()
      const pad = PADS.find((p) => padKey(p.id, p.key) === k)
      if (pad) return playPad(pad)
      const mine = sfx.find((i) => padKey(i.id) === k)
      if (mine) return void playSfx(mine)
      const hit = voices.find((v) => padKey(`voice:${v.id}`) === k)
      if (hit) pick(hit)
    }
  })
  useEffect(() => {
    const fn = (e: KeyboardEvent): void => keyHandler.current(e)
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])

  // 全局快捷键：游戏中窗口失焦也能切换，必须带修饰键，且只注册已设置的槽位
  const slotHandler = useRef<(id: string) => void>(() => {})
  slotHandler.current = (id) => {
    if (id.startsWith('slot:')) {
      const v = byId(s.pins[Number(id.slice(5))])
      if (v) pick(v)
      return
    }
    const pad = PADS.find((p) => `pad:${p.id}` === id)
    if (pad) return playPad(pad)
    const mine = sfx.find((i) => `sfx:${i.id}` === id)
    if (mine) return void playSfx(mine)
    const hit = voices.find((v) => `voice:${v.id}` === id)
    if (hit) pick(hit)
  }
  useEffect(() => window.api.onShortcutSlot((id) => slotHandler.current(id)), [])
  const globalItems = (): { accel: string; id: string }[] => {
    if (!s.globalKeys) return []
    const items = s.pins.flatMap((p, i) =>
      p ? [{ accel: `${s.globalMod}+${SLOT_ACCEL[i]}`, id: `slot:${i}` }] : []
    )
    const keyed = [
      ...PADS.map((p) => ({ id: `pad:${p.id}`, k: padKey(p.id, p.key) })),
      ...sfx.map((i) => ({ id: `sfx:${i.id}`, k: padKey(i.id) })),
      ...voices.map((v) => ({ id: `voice:${v.id}`, k: padKey(`voice:${v.id}`) }))
    ]
    for (const { id, k } of keyed) {
      if (/^[a-z0-9]$/i.test(k)) items.push({ accel: `${s.globalMod}+${k.toUpperCase()}`, id })
    }
    return items
  }
  const globalSig = JSON.stringify(globalItems())
  useEffect(() => {
    void window.api.shortcutsSet(JSON.parse(globalSig)).then((failed) => {
      if (failed.length) say(t('快捷键被其他程序占用：{keys}', { keys: failed.join(', ') }), 4000)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalSig])

  const inputs = devices.filter((d) => d.isInput)
  const outputs = devices.filter((d) => !d.isInput)
  const isLive = s.live && !s.muted

  return (
    <div
      className={`app ${isMac ? 'mac' : 'win'} ${maxed ? 'maxed' : ''}`}
      style={{ ['--hue' as string]: voice.hue }}
    >
      <header className={`top ${isLive ? 'live' : ''}`} style={{ ['--lv' as string]: level }}>
        <div className="brand">
          <img src={logo} alt="" />
          <span>FineVoice</span>
          <em>Changer</em>
        </div>
        <div className="rail-spacer" />
        <div className="top-actions">
          <input
            ref={searchRef}
            className={`search ${searchOpen ? 'open' : ''}`}
            placeholder={t('搜索声音')}
            value={query}
            tabIndex={searchOpen ? 0 : -1}
            onChange={(e) => {
              setQuery(e.target.value)
              setView('voices')
            }}
            onBlur={() => {
              if (!query) setSearchOpen(false)
            }}
          />
          <button
            className={`tool ${searchOpen ? 'on' : ''}`}
            title={t('搜索声音（Ctrl+F）')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (searchOpen && !query) return setSearchOpen(false)
              openSearch()
            }}
          >
            <svg {...TOOL_ICON}>
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
          </button>
          <button
            className="tool"
            title={t('通知')}
            onClick={() => setPop(pop === 'notice' ? '' : 'notice')}
          >
            <svg {...TOOL_ICON}>
              <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
              <path d="M10 21h4" />
            </svg>
            {notice && <i className="dot" />}
          </button>
          <button
            className="tool"
            title={t('加入 Discord 社区')}
            onClick={() => window.open('https://discord.gg/H2KSx2Q5Sz')}
          >
            <svg {...TOOL_ICON}>
              <path d="M8 8c2.6-1 5.4-1 8 0 1.8 2.6 2.6 5.2 2.4 8-1.2.9-2.4 1.4-3.6 1.8l-.8-1.4M8 8C6.2 10.6 5.4 13.2 5.6 16c1.2.9 2.4 1.4 3.6 1.8l.8-1.4" />
              <circle cx="9.5" cy="12.5" r="1" />
              <circle cx="14.5" cy="12.5" r="1" />
            </svg>
          </button>
          <button
            className="tool"
            title={t('帮助')}
            onClick={() => window.open('https://www.finevoice.ai')}
          >
            <svg {...TOOL_ICON}>
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01" />
            </svg>
          </button>
          <button
            className="tool"
            title={user ? user.name || user.email : t(loggingIn ? '等待浏览器授权…' : '登录')}
            onClick={() => (user ? setPop(pop === 'account' ? '' : 'account') : void login())}
          >
            {user?.avatar ? (
              <img className="user-img" src={user.avatar} alt="" />
            ) : (
              <svg {...TOOL_ICON}>
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c0-3.9 3.1-6 7-6s7 2.1 7 6" />
              </svg>
            )}
          </button>
          {pop === 'notice' && (
            <div className="pop">
              <b>{t('通知')}</b>
              <p>{notice ? notice.message : t('欢迎使用 FineVoice Changer。暂无新消息。')}</p>
              {notice?.link_url && (
                <button className="pop-btn" onClick={() => openLink(notice.link_url)}>
                  {notice.button_text || t('立即查看')}
                </button>
              )}
            </div>
          )}
          {pop === 'account' && user && (
            <div className="pop">
              <b>{user.name || user.email}</b>
              {user.name && user.email && <p>{user.email}</p>}
              <button onClick={() => void logout()}>{t('退出登录')}</button>
            </div>
          )}
        </div>
      </header>

      <div className="body">
        <nav className="rail">
          <button
            className={view === 'voices' ? 'active' : ''}
            title={t('声音')}
            onClick={() => setView('voices')}
          >
            <svg {...ICON}>
              <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
          <button
            className={view === 'create' ? 'active' : ''}
            title={t('创建我的声音')}
            onClick={() => setView('create')}
          >
            <svg {...ICON}>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          </button>
          <button
            className={view === 'sounds' ? 'active' : ''}
            title={t('音效板')}
            onClick={() => setView('sounds')}
          >
            <svg {...ICON}>
              <rect x="4" y="4" width="7" height="7" rx="1.5" />
              <rect x="13" y="4" width="7" height="7" rx="1.5" />
              <rect x="4" y="13" width="7" height="7" rx="1.5" />
              <rect x="13" y="13" width="7" height="7" rx="1.5" />
            </svg>
          </button>
          <button
            className={view === 'files' ? 'active' : ''}
            title={t('文件变声')}
            onClick={() => setView('files')}
          >
            <svg {...ICON}>
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5M9 17v-3M12 17v-6M15 17v-2" />
            </svg>
          </button>
          <button
            className={view === 'models' ? 'active' : ''}
            title={t('模型管理')}
            onClick={() => setView('models')}
          >
            <svg {...ICON}>
              <path d="M12 3v12M7 10l5 5 5-5" />
              <path d="M5 20h14" />
            </svg>
          </button>
          <span className="rail-sep" />
          <button
            className={view === 'shortcuts' ? 'active' : ''}
            title={t('快捷键')}
            onClick={() => setView('shortcuts')}
          >
            <svg {...ICON}>
              <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
              <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" />
            </svg>
          </button>
          <button
            className={view === 'settings' ? 'active' : ''}
            title={t('设置')}
            onClick={() => setView('settings')}
          >
            <svg {...ICON}>
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
            </svg>
          </button>
          <button
            className={view === 'about' ? 'active' : ''}
            title={t('关于我们')}
            onClick={() => setView('about')}
          >
            <svg {...ICON}>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v6M12 7.5v.01" />
            </svg>
          </button>
        </nav>
        {view === 'about' && <GameBackdrop />}
        <main className="main" key={view}>
          {view === 'voices' ? (
            <>
              <div className="cats">
                {CATEGORIES.map((c) => (
                  <button key={c} className={cat === c ? 'active' : ''} onClick={() => setCat(c)}>
                    {t(c)}
                  </button>
                ))}
              </div>
              {shown.length === 0 ? (
                <div className="empty">
                  {t(cat === '我的' ? '还没有自己的声音' : '没有匹配的声音')}
                  {cat === '我的' && (
                    <button className="sfx-submit" onClick={() => setView('create')}>
                      {t('创建我的声音')}
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid">
                  {shown.map((v) => (
                    <button
                      key={v.id}
                      className={`vcard ${v.id === voice.id ? 'active' : ''}`}
                      style={{ ['--hue' as string]: v.hue }}
                      onClick={() => pick(v)}
                    >
                      <span
                        role="button"
                        className="vcard-gear"
                        title={t('调音')}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (v.id !== voice.id) pick(v)
                          set({ panelOpen: v.id === voice.id ? !s.panelOpen : true })
                        }}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        >
                          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                          <circle cx="16" cy="7" r="2" />
                          <circle cx="8" cy="17" r="2" />
                        </svg>
                      </span>
                      <span className="vkeys">
                        {slotOf(v.id) >= 0 && <kbd>{slotLabel(slotOf(v.id))}</kbd>}
                        <kbd
                          className={`key-edit ${binding === `voice:${v.id}` ? 'binding' : ''} ${padKey(`voice:${v.id}`) ? 'set' : ''}`}
                          title={t('点击设置快捷键')}
                          onClick={(e) => {
                            e.stopPropagation()
                            setBinding(binding === `voice:${v.id}` ? '' : `voice:${v.id}`)
                          }}
                        >
                          {binding === `voice:${v.id}`
                            ? t('按键…')
                            : padKey(`voice:${v.id}`).toUpperCase() || '＋'}
                        </kbd>
                      </span>
                      <span className="emoji">
                        <Face v={v} />
                      </span>
                      <span className="vname">{t(v.name)}</span>
                      <span className="vcat">{t(v.category)}</span>
                    </button>
                  ))}
                  {(cat === 'AI' || cat === '我的' || cat === '全部') && (
                    <button className="vcard add" onClick={() => setView('create')}>
                      <span className="emoji">＋</span>
                      <span className="vname">{t('创建我的声音')}</span>
                    </button>
                  )}
                </div>
              )}
            </>
          ) : view === 'create' ? (
            <CreateVoicePage
              onNeedKey={() => void login()}
              onCreated={(v) => {
                set({ customVoices: [...s.customVoices, v], voiceId: v.id })
                setCat(v.ai ? 'AI' : '我的')
                setView('voices')
                say(t('已创建：{name}', { name: v.name }))
              }}
            />
          ) : view === 'about' ? (
            <About say={say} />
          ) : view === 'models' ? (
            <Models say={say} />
          ) : view === 'shortcuts' ? (
            <div className="settings">
              <div className="kb-tabs">
                {(
                  [
                    ['voices', '声音'],
                    ['sounds', '音效板'],
                    ['global', '全局与说明']
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    className={kbTab === id ? 'on' : ''}
                    onClick={() => {
                      setKbTab(id)
                      setKbQ('')
                      setKbCat('全部')
                      setBinding('')
                    }}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
              {kbTab === 'voices' && (
                <>
                  <section className="set-card">
                    <h3>{t('声音预设（小键盘）')}</h3>
                    <p className="hint">
                      {t(
                        '把常用的声音固定到小键盘的 0-9、Del、Enter 这 12 个按键上，在任何页面按对应按键即可切换，布局与实际小键盘一致。'
                      )}
                    </p>
                    <div className="numpad">
                      {Array.from({ length: SLOTS }, (_, i) => (
                        <div key={i} className="slot-row" style={{ gridArea: SLOT_KEYS[i][0] }}>
                          <kbd>{slotLabel(i)}</kbd>
                          <button
                            className="slot-btn"
                            onClick={() => {
                              setPickQ('')
                              setPickSlot(i)
                            }}
                          >
                            {byId(s.pins[i] ?? '') ? (
                              <>
                                <span className="emoji">
                                  <Face v={byId(s.pins[i])!} />
                                </span>
                                <span>{t(byId(s.pins[i])!.name)}</span>
                              </>
                            ) : (
                              <span className="slot-empty">{t('未设置')}</span>
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                    {pickSlot >= 0 && (
                      <div className="pick-mask" onClick={() => setPickSlot(-1)}>
                        <div className="pick-box" onClick={(e) => e.stopPropagation()}>
                          <h4>{t('选择小键盘 {slot} 的声音', { slot: slotLabel(pickSlot) })}</h4>
                          <input
                            autoFocus
                            placeholder={t('搜索声音')}
                            value={pickQ}
                            onChange={(e) => setPickQ(e.target.value)}
                          />
                          <div className="pick-list">
                            <button
                              className="pick-item"
                              onClick={() => {
                                const pins = [...s.pins]
                                pins[pickSlot] = ''
                                set({ pins })
                                setPickSlot(-1)
                              }}
                            >
                              <span className="slot-empty">{t('清除此按键')}</span>
                            </button>
                            {voices
                              .filter(
                                (v) =>
                                  !pickQ.trim() ||
                                  (t(v.name) + t(v.category)).includes(pickQ.trim())
                              )
                              .map((v) => {
                                const at = s.pins.indexOf(v.id)
                                return (
                                  <button
                                    key={v.id}
                                    className={'pick-item' + (at === pickSlot ? ' on' : '')}
                                    onClick={() => {
                                      const pins = s.pins.map((p) => (p === v.id ? '' : p))
                                      pins[pickSlot] = v.id
                                      set({ pins })
                                      setPickSlot(-1)
                                    }}
                                  >
                                    <span className="emoji">
                                      <Face v={v} />
                                    </span>
                                    <span className="vname">{t(v.name)}</span>
                                    <span className="vcat">{t(v.category)}</span>
                                    {at >= 0 && <kbd>{slotLabel(at)}</kbd>}
                                  </button>
                                )
                              })}
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                  <section className="set-card">
                    <h3>{t('声音快捷键')}</h3>
                    <p className="hint">
                      {t('点击按键后按下新按键进行修改，Backspace 清除，Esc 取消。')}
                    </p>
                    <input
                      className="kb-search"
                      placeholder={t('搜索声音')}
                      value={kbQ}
                      onChange={(e) => setKbQ(e.target.value)}
                    />
                    <div className="kb-grid">
                      {voices
                        .filter(
                          (v) => !kbQ.trim() || (t(v.name) + t(v.category)).includes(kbQ.trim())
                        )
                        .map((v) => (
                          <div key={v.id} className="kb-item">
                            <span className="emoji">
                              <Face v={v} />
                            </span>
                            <span className="kb-name">{t(v.name)}</span>
                            {keyCap(`voice:${v.id}`)}
                          </div>
                        ))}
                    </div>
                  </section>
                </>
              )}
              {kbTab === 'global' && (
                <>
                  <section className="set-card">
                    <h3>{t('游戏中使用')}</h3>
                    <p className="hint">
                      {t(
                        '开启后，窗口在后台或游戏全屏时也能切换声音。为避免和游戏按键冲突，需要同时按住修饰键，且只有已设置的按键会被占用，音效板和 AI 音效的字母键同样需要修饰键（如 {mod}+Q）。',
                        { mod: s.globalMod }
                      )}
                    </p>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={s.globalKeys}
                        onChange={(e) => set({ globalKeys: e.target.checked })}
                      />
                      <span>{t('启用全局快捷键')}</span>
                    </label>
                    {s.globalKeys && (
                      <div className="slot-row" style={{ marginTop: 10 }}>
                        <span>{t('修饰键')}</span>
                        <select
                          value={s.globalMod}
                          onChange={(e) => set({ globalMod: e.target.value })}
                        >
                          {['Ctrl+Alt', 'Ctrl+Shift', 'Alt+Shift'].map((m) => (
                            <option key={m}>{m}</option>
                          ))}
                        </select>
                        <span className="hint">
                          {t('例如 {mod}+小键盘 1', { mod: s.globalMod })}
                        </span>
                      </div>
                    )}
                  </section>
                </>
              )}
              {kbTab === 'sounds' &&
                (() => {
                  const all = [
                    ...PADS.map((p) => ({
                      id: p.id,
                      emoji: p.emoji,
                      name: t(p.name),
                      def: p.key,
                      cat: p.category
                    })),
                    ...sfx.map((i) => ({
                      id: i.id,
                      emoji: '✨',
                      name: i.name,
                      def: '',
                      cat: i.category ?? '我的'
                    }))
                  ]
                  const list = all.filter(
                    (p) =>
                      (kbCat === '全部' || p.cat === kbCat) &&
                      (!kbOnly || padKey(p.id, p.def)) &&
                      (!kbQ.trim() || p.name.includes(kbQ.trim()))
                  )
                  return (
                    <section className="set-card">
                      <h3>{t('音效板快捷键')}</h3>
                      <p className="hint">
                        {t('点击按键后按下新按键进行修改，Backspace 清除，Esc 取消。')}
                      </p>
                      <div className="kb-tools">
                        <input
                          className="kb-search"
                          placeholder={t('搜索音效')}
                          value={kbQ}
                          onChange={(e) => setKbQ(e.target.value)}
                        />
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={kbOnly}
                            onChange={(e) => setKbOnly(e.target.checked)}
                          />
                          <span>{t('只看已设置')}</span>
                        </label>
                        <button
                          className="kb-clear"
                          onClick={() => {
                            const next = { ...s.padKeys }
                            for (const p of all) next[p.id] = ''
                            set({ padKeys: next })
                            say(t('快捷键已清除'))
                          }}
                        >
                          {t('清除全部')}
                        </button>
                      </div>
                      <div className="kb-chips">
                        {SOUND_CATEGORIES.map((c) => (
                          <button
                            key={c}
                            className={kbCat === c ? 'on' : ''}
                            onClick={() => setKbCat(c)}
                          >
                            {t(c)}
                          </button>
                        ))}
                      </div>
                      <div className="kb-grid">
                        {list.map((p) => (
                          <div key={p.id} className="kb-item">
                            <span className="emoji">{p.emoji}</span>
                            <span className="kb-name">{p.name}</span>
                            {keyCap(p.id, p.def)}
                          </div>
                        ))}
                      </div>
                      {list.length === 0 && <p className="hint">{t('没有匹配的音效')}</p>}
                    </section>
                  )
                })()}
              {kbTab === 'global' && (
                <section className="set-card">
                  <h3>{t('快捷键说明')}</h3>
                  <div className="keys">
                    <div>
                      <kbd>Space</kbd> {t('开/关变声')}
                    </div>
                    <div>
                      <kbd>{t('小键盘')}</kbd> {t('切换已固定（📌）的声音')}
                    </div>
                    <div>
                      <kbd>←</kbd> <kbd>→</kbd> {t('上/下一个声音')}
                    </div>
                    <div>
                      <kbd>M</kbd> {t('静音')} <kbd>H</kbd> {t('听自己')}
                    </div>
                    <div>
                      <kbd>T</kbd> {t('显示/隐藏调音面板')} <kbd>Tab</kbd> {t('声音/音效板')}
                    </div>
                    <div>
                      <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> <kbd>A</kbd> <kbd>S</kbd>{' '}
                      <kbd>D</kbd> <kbd>F</kbd> {t('音效')}
                    </div>
                    <div>
                      <kbd>Ctrl+F</kbd> {t('搜索')}
                    </div>
                  </div>
                </section>
              )}
            </div>
          ) : view === 'files' ? (
            <FileVoice voices={voices} say={say} />
          ) : view === 'sounds' ? (
            <>
              <div className="cats">
                {SOUND_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    className={soundCat === c ? 'active' : ''}
                    onClick={() => setSoundCat(c)}
                  >
                    {t(c)}
                  </button>
                ))}
                <button
                  className="sfx-open"
                  onClick={() => {
                    setSfxCat(soundCat === '全部' ? '我的' : soundCat)
                    setSfxOpen(true)
                  }}
                >
                  {sfxBusy ? t('生成中…') : t('＋ 添加音效')}
                </button>
              </div>
              {soundCat === '我的' && sfx.every((i) => (i.category ?? '我的') !== '我的') && (
                <div className="empty">
                  <span className="empty-icon">🎵</span>
                  <div className="empty-title">{t('还没有自己的音效')}</div>
                  <div className="empty-sub">{t('用 AI 生成，或上传一段 15 秒内的音频')}</div>
                  <button
                    className="sfx-submit"
                    onClick={() => {
                      setSfxCat('我的')
                      setSfxOpen(true)
                    }}
                  >
                    {t('＋ 添加音效')}
                  </button>
                </div>
              )}
              <div className="grid">
                {sfx
                  .filter((i) => soundCat === '全部' || (i.category ?? '我的') === soundCat)
                  .map((i) => (
                    <button
                      key={i.id}
                      className={`vcard pad ${playing === i.id ? 'hit' : ''}`}
                      title={i.prompt}
                      onClick={() => void playSfx(i)}
                    >
                      <span
                        className="sfx-del"
                        title={t('删除')}
                        onClick={(e) => {
                          e.stopPropagation()
                          removeSfx(i.id)
                        }}
                      >
                        ×
                      </span>
                      <kbd
                        className={`key-edit ${binding === i.id ? 'binding' : ''}`}
                        title={t('点击设置快捷键')}
                        onClick={(e) => {
                          e.stopPropagation()
                          setBinding(binding === i.id ? '' : i.id)
                        }}
                      >
                        {binding === i.id ? t('按键…') : padKey(i.id).toUpperCase() || '＋'}
                      </kbd>
                      <span className="emoji">✨</span>
                      <span className="vname">{i.name}</span>
                      <span className="vcat">{t('AI 生成')}</span>
                    </button>
                  ))}
                {PADS.filter((p) => soundCat === '全部' || p.category === soundCat).map((p) => (
                  <button
                    key={p.id}
                    className={`vcard pad ${playing === p.id ? 'hit' : ''}`}
                    onClick={() => playPad(p)}
                  >
                    <kbd
                      className={`key-edit ${binding === p.id ? 'binding' : ''}`}
                      title={t('点击设置快捷键')}
                      onClick={(e) => {
                        e.stopPropagation()
                        setBinding(binding === p.id ? '' : p.id)
                      }}
                    >
                      {binding === p.id ? t('按键…') : padKey(p.id, p.key).toUpperCase() || '＋'}
                    </kbd>
                    <span className="emoji">{p.emoji}</span>
                    <span className="vname">{t(p.name)}</span>
                    <span className="vcat">{t(p.category)}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="settings">
              <section className="set-card">
                <h3>{t('语言')}</h3>
                <p className="hint">{t('选择界面语言')}</p>
                <select value={s.lang} onChange={(e) => set({ lang: e.target.value as Lang })}>
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </section>
              <section className="set-card">
                <h3>{t('音频设备')}</h3>
                <label className="device">
                  <span>{t('输入（麦克风）')}</span>
                  <select
                    value={s.inputDevice}
                    onChange={(e) => set({ inputDevice: e.target.value })}
                  >
                    <option value="">{t('系统默认')}</option>
                    {inputs.map((d) => (
                      <option key={d.name}>{d.name}</option>
                    ))}
                  </select>
                </label>
                <label className="device">
                  <span>{t('输出（耳机 / 扬声器）')}</span>
                  <select
                    value={s.outputDevice}
                    onChange={(e) => set({ outputDevice: e.target.value })}
                  >
                    <option value="">{t('系统默认')}</option>
                    {outputs.map((d) => (
                      <option key={d.name}>{d.name}</option>
                    ))}
                  </select>
                </label>
                <p className="hint">
                  {t('在游戏或 Discord 里，把麦克风选为 FineVoice 虚拟麦克风。')}
                </p>
              </section>
              <section className="set-card">
                <h3>{t('虚拟麦克风')}</h3>
                <p className="hint">
                  {t('把变声后的声音送入 VB-Cable 虚拟声卡，其他软件就能把它当作麦克风使用。')}
                </p>
                <ol className="vm-steps">
                  <li>
                    {t(
                      '点“下载并安装 VB-Cable”（免费，来自 VB-Audio 官网），在弹出的安装程序里选 Install Driver，完成后重启电脑，再点“重新检测”。'
                    )}
                  </li>
                  <li>{t('开启下方“推送到虚拟麦克风”。')}</li>
                  <li>
                    {t('在 Discord、游戏、会议软件里把麦克风选为')}{' '}
                    <b>CABLE Output (VB-Audio Virtual Cable)</b>
                  </li>
                  <li>{t('“输出”选你的耳机；想听自己时打开“听自己”。')}</li>
                </ol>
                <div className="vm-status">
                  <span className={`vm-dot ${cable ? 'ok' : ''}`} />
                  <span>
                    {cable ? t('已检测到：{name}', { name: cable }) : t('未检测到 VB-Cable')}
                  </span>
                  <button
                    className="vm-link"
                    onClick={() => void window.api.listDevices().then(setDevices)}
                  >
                    {t('重新检测')}
                  </button>
                  {!cable && (
                    <button
                      className="vm-link"
                      disabled={vcBusy}
                      onClick={() => {
                        setVcBusy(true)
                        say(t('正在从 VB-Audio 官网下载…'), 3000)
                        void window.api.vcableInstall().then((err) => {
                          setVcBusy(false)
                          say(err ? t(err) : t('安装程序已启动，安装完成后重启电脑'), 4000)
                        })
                      }}
                    >
                      {vcBusy ? t('下载中…') : t('下载并安装 VB-Cable')}
                    </button>
                  )}
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={s.virtualMic}
                    disabled={!cable}
                    onChange={(e) => set({ virtualMic: e.target.checked })}
                  />
                  <span>{t('推送到虚拟麦克风')}</span>
                </label>
              </section>
              <section className="set-card">
                <h3>{t('音量与延迟')}</h3>
                <Slider
                  label={t('输入增益')}
                  value={s.inputGain}
                  unit="%"
                  onChange={(v) => set({ inputGain: v })}
                />
                <Slider
                  label={t('输出音量')}
                  value={s.outputVolume}
                  unit="%"
                  onChange={(v) => set({ outputVolume: v })}
                />
                <Slider
                  label={t('听自己音量')}
                  value={s.hearVolume}
                  unit="%"
                  onChange={(v) => set({ hearVolume: v })}
                />
                <div className="seg">
                  {(['low', 'balanced', 'stable'] as Latency[]).map((l) => (
                    <button
                      key={l}
                      className={s.latency === l ? 'active' : ''}
                      onClick={() => set({ latency: l })}
                    >
                      {t({ low: '低延迟', balanced: '均衡', stable: '高稳定' }[l])}
                    </button>
                  ))}
                </div>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={s.noiseReduction}
                    onChange={(e) => set({ noiseReduction: e.target.checked })}
                  />
                  {t('降噪')}
                </label>
              </section>
            </div>
          )}
        </main>

        <aside
          className={`inspector ${s.panelOpen && view !== 'settings' && view !== 'about' && view !== 'shortcuts' && view !== 'models' ? 'open' : ''}`}
          aria-hidden={!s.panelOpen}
        >
          <div className="insp-inner">
            <div className="ptabs">
              <span className="ptitle">{t('调音')}</span>
              <button
                className="ghost icon"
                title={t('收起（T）')}
                onClick={() => set({ panelOpen: false })}
              >
                ✕
              </button>
            </div>

            {
              <>
                <div className="insp-head">
                  <div className="avatar">
                    <Face v={voice} />
                  </div>
                  <div className="insp-title">
                    <div className="insp-name">{t(voice.name)}</div>
                    <div className="hint">
                      {voice.custom ? t('我的声音') : t(voice.category)}
                      {modified ? ` · ${t('已修改')}` : ''}
                    </div>
                  </div>
                  <button
                    className={`pin ${slotOf(voice.id) >= 0 ? 'on' : ''}`}
                    title={t('固定到快捷栏')}
                    onClick={togglePin}
                  >
                    📌
                  </button>
                </div>
                <Slider
                  label={t('音调')}
                  value={params.pitch}
                  min={-12}
                  max={12}
                  onChange={up('pitch')}
                />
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
                <div className="insp-actions">
                  {saving ? (
                    <>
                      <input
                        className="text-input"
                        placeholder={t('声音名称')}
                        value={saveName}
                        autoFocus
                        onChange={(e) => setSaveName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveVoice()}
                      />
                      <button className="primary" disabled={!saveName.trim()} onClick={saveVoice}>
                        {t('保存')}
                      </button>
                      <button onClick={() => setSaving(false)}>{t('取消')}</button>
                    </>
                  ) : (
                    <>
                      <button
                        disabled={!modified}
                        onClick={() => {
                          set({ tweaks: { ...s.tweaks, [voice.id]: undefined } })
                          say(t('已恢复预设'))
                        }}
                      >
                        {t('恢复预设')}
                      </button>
                      <button onClick={() => setSaving(true)}>{t('另存为')}</button>
                      {voice.custom && (
                        <button
                          onClick={() => {
                            if (voice.ai?.startsWith('custom:'))
                              void window.api.speakerDelete(voice.ai.slice(7))
                            set({
                              customVoices: s.customVoices.filter((v) => v.id !== voice.id),
                              pins: s.pins.map((p) => (p === voice.id ? '' : p)),
                              voiceId: 'original'
                            })
                            say(t('已删除'))
                          }}
                        >
                          {t('删除')}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </>
            }
          </div>
        </aside>
      </div>

      {['files', 'models', 'shortcuts', 'settings', 'about'].includes(view) && !barPeek && (
        <button
          className={`bar-mini ${isLive ? 'live' : ''}`}
          title={t('展开控制条')}
          onClick={() => setBarPeek(true)}
        >
          <Face v={voice} />
        </button>
      )}
      <footer
        className={`bar ${['files', 'models', 'shortcuts', 'settings', 'about'].includes(view) && !barPeek ? 'away' : ''}`}
        onMouseLeave={() => setBarPeek(false)}
      >
        <button
          className={`bar-btn ${s.muted ? 'off' : ''}`}
          onClick={toggleMute}
          title={t('静音（M）')}
        >
          {s.muted ? (
            <svg {...ICON}>
              <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              <path d="M4 4l16 16" />
            </svg>
          ) : (
            <svg {...ICON}>
              <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          )}
        </button>
        <button
          className={`bar-btn ${s.hearMyself ? 'on' : ''}`}
          onClick={() => set({ hearMyself: !s.hearMyself })}
          title={t('听自己（H）')}
        >
          <svg {...ICON}>
            <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
            <rect x="3" y="14" width="4" height="6" rx="1.5" />
            <rect x="17" y="14" width="4" height="6" rx="1.5" />
          </svg>
        </button>
        <button
          className={`bar-main ${isLive ? 'live' : ''}`}
          style={{ ['--lv' as string]: level }}
          onClick={toggleLive}
          onWheel={(e) => step(e.deltaY > 0 ? 1 : -1)}
          title={t('开/关变声（空格），滚轮切换声音')}
        >
          <span className="bar-face">
            <Face v={voice} />
          </span>
        </button>
        <button
          className={`bar-btn ${cable && s.virtualMic ? 'on' : ''}`}
          role="switch"
          aria-checked={!!cable && s.virtualMic}
          disabled={vcBusy}
          onClick={toggleVirtual}
          title={`${t('虚拟麦克风')} · ${
            cable
              ? s.virtualMic
                ? t('已开启')
                : t('已关闭')
              : vcPending
                ? t('请重启电脑后生效')
                : t('首次使用需安装驱动')
          }`}
        >
          <svg {...ICON}>
            <path d="M4 9v6M8 6v12M12 3v18M16 6v12M20 9v6" />
          </svg>
        </button>
        <button
          className={`bar-btn ${devMenu ? 'on' : ''}`}
          onClick={() => setDevMenu((v) => !v)}
          title={t('输入 / 输出设置')}
        >
          <svg {...ICON}>
            <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="8" cy="17" r="2" />
          </svg>
        </button>
        {devMenu && (
          <div className="dev-menu">
            <label className="device">
              <span>{t('输入 / 麦克风')}</span>
              <select value={s.inputDevice} onChange={(e) => set({ inputDevice: e.target.value })}>
                <option value="">{t('系统默认')}</option>
                {inputs.map((d) => (
                  <option key={d.name}>{d.name}</option>
                ))}
              </select>
            </label>
            <label className="device">
              <span>{t('输出 / 耳机')}</span>
              <select
                value={s.outputDevice}
                onChange={(e) => set({ outputDevice: e.target.value })}
              >
                <option value="">{t('系统默认')}</option>
                {outputs.map((d) => (
                  <option key={d.name}>{d.name}</option>
                ))}
              </select>
            </label>
            <Slider
              label={t('听自己音量')}
              value={s.hearVolume}
              unit="%"
              onChange={(v) => set({ hearVolume: v })}
            />
            <div className="dev-links">
              <button
                className="dev-more"
                onClick={() => {
                  setDevMenu(false)
                  set({ panelOpen: true })
                }}
              >
                {t('声音调节 ›')}
              </button>
              <button
                className="dev-more"
                onClick={() => {
                  setDevMenu(false)
                  setView('settings')
                }}
              >
                {t('更多音频设置 ⚙')}
              </button>
            </div>
          </div>
        )}
      </footer>

      {sfxOpen && (
        <div className="scrim" onMouseDown={() => setSfxOpen(false)}>
          <div className="sfx-modal" onMouseDown={(e) => e.stopPropagation()}>
            <button className="sfx-close" title={t('关闭')} onClick={() => setSfxOpen(false)}>
              ×
            </button>
            <h2>{t('添加音效')}</h2>
            <div className="sfx-tabs">
              <button className={sfxTab === 'ai' ? 'on' : ''} onClick={() => setSfxTab('ai')}>
                {t('✨ AI 生成')}
              </button>
              <button
                className={sfxTab === 'upload' ? 'on' : ''}
                onClick={() => setSfxTab('upload')}
              >
                {t('上传音频')}
              </button>
            </div>
            <div className="cv-label">{t('添加到分类')}</div>
            <div className="sfx-cats">
              {SOUND_CATEGORIES.filter((c) => c !== '全部').map((c) => (
                <button key={c} className={sfxCat === c ? 'on' : ''} onClick={() => setSfxCat(c)}>
                  {t(c)}
                </button>
              ))}
            </div>
            {sfxTab === 'upload' ? (
              <>
                <p className="sfx-hint">{t('上传 MP3 / WAV / OGG，最大 5 MB、15 秒。')}</p>
                <input
                  className="cv-name"
                  value={upName}
                  maxLength={12}
                  placeholder={t('音效名称')}
                  onChange={(e) => setUpName(e.target.value)}
                />
                <label className="cv-drop">
                  <b>{upFile ? upFile.name : t('选择 MP3 / WAV / OGG 文件')}</b>
                  <input
                    type="file"
                    accept=".mp3,.wav,.ogg,audio/*"
                    hidden
                    onChange={(e) => {
                      void pickSfxFile(e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                </label>
                <button className="sfx-submit" disabled={!upFile} onClick={() => void importSfx()}>
                  {t('添加到音效板')}
                </button>
              </>
            ) : (
              <>
                <p className="sfx-hint">{t('用一句话描述你想要的声音。')}</p>
                <textarea
                  autoFocus
                  rows={4}
                  value={sfxPrompt}
                  maxLength={200}
                  disabled={sfxBusy}
                  placeholder={t('例如：雷雨交加，远处有雷声')}
                  onChange={(e) => setSfxPrompt(e.target.value)}
                />
                <div className="sfx-examples">
                  {SFX_EXAMPLES.map((ex) => (
                    <button key={ex} disabled={sfxBusy} onClick={() => setSfxPrompt(t(ex))}>
                      {t(ex)}
                    </button>
                  ))}
                </div>
                <label className="sfx-dur">
                  <span>{t('时长')}</span>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    value={sfxDur}
                    disabled={sfxBusy}
                    style={{ '--pct': `${((sfxDur - 1) / 29) * 100}%` } as React.CSSProperties}
                    onChange={(e) => setSfxDur(Number(e.target.value))}
                  />
                  <b>{t('{n} 秒', { n: sfxDur })}</b>
                </label>
                <button
                  className="sfx-submit"
                  disabled={sfxBusy || !sfxPrompt.trim()}
                  onClick={() => void generateSfx()}
                >
                  {sfxBusy ? t('生成中，请稍候…') : t('开始生成')}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {!isMac && <WindowFrame onMax={setMaxed} />}

      {guide && (
        <Onboarding
          inputs={inputs}
          outputs={outputs}
          inputDevice={s.inputDevice}
          outputDevice={s.outputDevice}
          onInput={(inputDevice) => set({ inputDevice })}
          onOutput={(outputDevice) => set({ outputDevice })}
          onClose={() => setGuide(false)}
        />
      )}

      {forceUp && (
        <div className="force-up">
          <div className="force-card">
            <b>{forceUp.title || t('发现新版本')}</b>
            <small>v{forceUp.version}</small>
            <p>{forceUp.content}</p>
            <UpdateButton className="pop-btn" link={forceUp.link_url} say={say} />
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

export default App
