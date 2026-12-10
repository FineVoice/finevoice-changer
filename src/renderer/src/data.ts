import { EXTRA_PADS } from './extraPads'

export interface VoiceParams {
  pitch: number // semitones, -12..12
  formant: number // -100..100
  reverb: number // 0..100
  echo: number // 0..100
  distortion: number // 0..100
  ring?: number // 0..100 环调（机器人）
  chorus?: number // 0..100 合唱
  tremolo?: number // 0..100 颤音
  phone?: number // 0..100 电话/对讲机
}

export interface Voice {
  id: string
  name: string
  emoji: string
  avatar?: string
  hue: number
  category: string
  params: VoiceParams
  custom?: boolean
  /** Speaker file name (without .spk) for AI voice conversion. */
  ai?: string
}

export const CATEGORIES = [
  '全部',
  'AI',
  'FPS',
  '角色',
  '搞怪',
  '深沉',
  '高音',
  '机械',
  '环境',
  '我的'
]

const p = (
  pitch = 0,
  formant = 0,
  reverb = 0,
  echo = 0,
  distortion = 0,
  fx: Pick<VoiceParams, 'ring' | 'chorus' | 'tremolo' | 'phone'> = {}
): VoiceParams => ({
  pitch,
  formant,
  reverb,
  echo,
  distortion,
  ...fx
})

export const VOICES: Voice[] = [
  { id: 'ai-man', name: 'AI 男声', emoji: '🧔', hue: 215, category: 'AI', params: p(), ai: 'man' },
  {
    id: 'ai-egirl',
    name: 'AI 元气少女',
    emoji: '👧',
    hue: 320,
    category: 'AI',
    params: p(),
    ai: 'egirl'
  },
  {
    id: 'ai-grandpa',
    name: 'AI 老爷爷',
    emoji: '👴',
    hue: 35,
    category: 'AI',
    params: p(),
    ai: 'grandpa'
  },
  { id: 'original', name: '原声', emoji: '🎤', hue: 185, category: 'FPS', params: p() },
  {
    id: 'tactical',
    name: '战术耳麦',
    emoji: '🪖',
    hue: 140,
    category: 'FPS',
    params: p(-1, -10, 0, 0, 25)
  },
  {
    id: 'megaphone',
    name: '扩音喇叭',
    emoji: '📢',
    hue: 30,
    category: 'FPS',
    params: p(0, 0, 10, 0, 55)
  },
  { id: 'radio', name: '电台', emoji: '📻', hue: 50, category: 'FPS', params: p(0, -10, 0, 0, 70) },
  { id: 'young-girl', name: '少女', emoji: '👧', hue: 320, category: '角色', params: p(5, 35) },
  { id: 'kid', name: '小孩', emoji: '🧒', hue: 40, category: '角色', params: p(8, 50) },
  {
    id: 'elder',
    name: '老人',
    emoji: '👴',
    hue: 100,
    category: '角色',
    params: p(-2, -15, 0, 0, 20)
  },
  {
    id: 'villain',
    name: '反派',
    emoji: '🦹',
    hue: 280,
    category: '角色',
    params: p(-4, -30, 25, 10, 15)
  },
  { id: 'chipmunk', name: '花栗鼠', emoji: '🐿️', hue: 25, category: '搞怪', params: p(11, 60) },
  {
    id: 'alien',
    name: '外星人',
    emoji: '👽',
    hue: 130,
    category: '搞怪',
    params: p(4, 20, 30, 35)
  },
  {
    id: 'banana',
    name: '香蕉',
    emoji: '🍌',
    hue: 55,
    category: '搞怪',
    params: p(6, 25, 0, 0, 10)
  },
  { id: 'deep-man', name: '低沉大叔', emoji: '🧔', hue: 215, category: '深沉', params: p(-5, -40) },
  {
    id: 'monster',
    name: '怪兽',
    emoji: '👹',
    hue: 0,
    category: '深沉',
    params: p(-10, -70, 10, 0, 45)
  },
  {
    id: 'narrator',
    name: '旁白',
    emoji: '🎙️',
    hue: 260,
    category: '深沉',
    params: p(-3, -20, 30, 5)
  },
  { id: 'fairy', name: '精灵', emoji: '🧚', hue: 300, category: '高音', params: p(9, 45, 35, 20) },
  {
    id: 'robot',
    name: '机器人',
    emoji: '🤖',
    hue: 190,
    category: '机械',
    params: p(0, 0, 0, 20, 60)
  },
  {
    id: 'cyborg',
    name: '半机械',
    emoji: '🦾',
    hue: 205,
    category: '机械',
    params: p(-2, -15, 5, 25, 40)
  },
  { id: 'cave', name: '山洞', emoji: '🕳️', hue: 270, category: '环境', params: p(-1, 0, 80, 50) },
  { id: 'hall', name: '大厅', emoji: '🏛️', hue: 200, category: '环境', params: p(0, 0, 65, 15) },
  {
    id: 'phone',
    name: '电话里的声音',
    emoji: '☎️',
    hue: 45,
    category: 'FPS',
    params: p(0, 0, 0, 0, 15, { phone: 100 })
  },
  {
    id: 'walkie',
    name: '对讲机',
    emoji: '📡',
    hue: 95,
    category: 'FPS',
    params: p(0, -5, 0, 0, 35, { phone: 100, tremolo: 10 })
  },
  {
    id: 'ghost',
    name: '幽灵',
    emoji: '👻',
    hue: 250,
    category: '搞怪',
    params: p(-2, -20, 70, 40, 0, { chorus: 70, tremolo: 35 })
  },
  {
    id: 'alien2',
    name: '外星生物',
    emoji: '🛸',
    hue: 150,
    category: '搞怪',
    params: p(5, 25, 25, 20, 0, { ring: 45, tremolo: 25, chorus: 30 })
  },
  {
    id: 'robot2',
    name: '机器人 2.0',
    emoji: '🦿',
    hue: 175,
    category: '机械',
    params: p(-1, -10, 5, 10, 20, { ring: 70, chorus: 20 })
  },
  {
    id: 'dalek',
    name: '戴立克',
    emoji: '🔊',
    hue: 215,
    category: '机械',
    params: p(-3, -20, 0, 0, 30, { ring: 100 })
  }
]

export interface Pad {
  id: string
  name: string
  emoji: string
  key: string
  freq: number
  category: string
  // 合成参数：波形、结束频率（滑音）、时长（秒）、音量倍数；noise 时 freq 为滤波截止频率
  wave?: 'sine' | 'square' | 'sawtooth' | 'triangle'
  f1?: number
  dur?: number
  vol?: number
  noise?: 'low' | 'high'
}

export const SOUND_CATEGORIES = [
  '全部',
  '梗音效',
  '热门',
  '搞怪',
  '游戏',
  '动物',
  '环境',
  '鼓组',
  '科幻 / UI',
  '我的'
]

const BASE_PADS: Pad[] = [
  { id: 'clap', name: '掌声', emoji: '👏', key: 'q', freq: 220, category: '热门' },
  { id: 'laugh', name: '笑声', emoji: '😂', key: 'w', freq: 330, category: '搞怪' },
  { id: 'drum', name: '鼓点', emoji: '🥁', key: 'e', freq: 110, category: '热门' },
  { id: 'horn', name: '喇叭', emoji: '📯', key: 'r', freq: 440, category: '搞怪' },
  { id: 'bell', name: '铃声', emoji: '🔔', key: 'a', freq: 880, category: '环境' },
  { id: 'wow', name: '哇', emoji: '😮', key: 's', freq: 520, category: '搞怪' },
  { id: 'fail', name: '失败', emoji: '💥', key: 'd', freq: 160, category: '游戏' },
  { id: 'win', name: '胜利', emoji: '🏆', key: 'f', freq: 660, category: '游戏' },

  {
    id: 'airhorn',
    name: '空气喇叭',
    emoji: '📢',
    key: '',
    freq: 466,
    category: '梗音效',
    wave: 'sawtooth',
    dur: 0.8
  },
  {
    id: 'vineboom',
    name: '爆响',
    emoji: '💣',
    key: '',
    freq: 90,
    category: '梗音效',
    f1: 35,
    dur: 0.9,
    vol: 2.2
  },
  {
    id: 'trombone',
    name: '悲伤长号',
    emoji: '🎺',
    key: '',
    freq: 233,
    category: '梗音效',
    wave: 'sawtooth',
    f1: 150,
    dur: 1.2
  },
  {
    id: 'rimshot',
    name: '敲击梗',
    emoji: '🥁',
    key: '',
    freq: 3000,
    category: '梗音效',
    noise: 'high',
    dur: 0.15
  },
  {
    id: 'buzzer',
    name: '错误蜂鸣',
    emoji: '❌',
    key: '',
    freq: 120,
    category: '梗音效',
    wave: 'square',
    dur: 0.6
  },
  {
    id: 'explosion',
    name: '爆炸',
    emoji: '💥',
    key: '',
    freq: 500,
    category: '梗音效',
    noise: 'low',
    dur: 1.2,
    vol: 2
  },

  {
    id: 'wind',
    name: '风声',
    emoji: '🌬️',
    key: '',
    freq: 600,
    category: '环境',
    noise: 'low',
    dur: 2
  },
  {
    id: 'rain',
    name: '雨声',
    emoji: '🌧️',
    key: '',
    freq: 4000,
    category: '环境',
    noise: 'high',
    dur: 2,
    vol: 0.5
  },
  {
    id: 'thunder',
    name: '雷声',
    emoji: '⛈️',
    key: '',
    freq: 200,
    category: '环境',
    noise: 'low',
    dur: 1.8,
    vol: 2
  },

  {
    id: 'kick',
    name: '底鼓',
    emoji: '🦶',
    key: '',
    freq: 150,
    category: '鼓组',
    f1: 40,
    dur: 0.35,
    vol: 2
  },
  {
    id: 'snare',
    name: '军鼓',
    emoji: '🪘',
    key: '',
    freq: 1800,
    category: '鼓组',
    noise: 'high',
    dur: 0.2
  },
  {
    id: 'hihat',
    name: '踩镲',
    emoji: '🔔',
    key: '',
    freq: 7000,
    category: '鼓组',
    noise: 'high',
    dur: 0.08,
    vol: 0.6
  },
  {
    id: 'tom',
    name: '通鼓',
    emoji: '🥁',
    key: '',
    freq: 200,
    category: '鼓组',
    f1: 90,
    dur: 0.4,
    vol: 1.6
  },

  {
    id: 'laser',
    name: '激光',
    emoji: '🔫',
    key: '',
    freq: 1800,
    category: '科幻 / UI',
    wave: 'sawtooth',
    f1: 200,
    dur: 0.3
  },
  {
    id: 'powerup',
    name: '能量提升',
    emoji: '⚡',
    key: '',
    freq: 400,
    category: '科幻 / UI',
    wave: 'square',
    f1: 1200,
    dur: 0.4,
    vol: 0.6
  },
  {
    id: 'uiclick',
    name: '点击',
    emoji: '🖱️',
    key: '',
    freq: 1200,
    category: '科幻 / UI',
    wave: 'square',
    dur: 0.05,
    vol: 0.5
  },
  {
    id: 'scan',
    name: '扫描',
    emoji: '📡',
    key: '',
    freq: 300,
    category: '科幻 / UI',
    wave: 'triangle',
    f1: 1500,
    dur: 0.6
  }
]

export const PADS: Pad[] = [...BASE_PADS, ...EXTRA_PADS]
