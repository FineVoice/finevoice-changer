export interface VoiceParams {
  pitch: number // semitones, -12..12
  formant: number // -100..100
  reverb: number // 0..100
  echo: number // 0..100
  distortion: number // 0..100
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

export const CATEGORIES = ['全部', 'AI', 'FPS', '角色', '搞怪', '深沉', '高音', '机械', '环境', '我的']

const p = (pitch = 0, formant = 0, reverb = 0, echo = 0, distortion = 0): VoiceParams => ({
  pitch,
  formant,
  reverb,
  echo,
  distortion
})

export const VOICES: Voice[] = [
  { id: 'ai-man', name: 'AI 男声', emoji: '🧔', hue: 215, category: 'AI', params: p(), ai: 'man' },
  { id: 'ai-egirl', name: 'AI 元气少女', emoji: '👧', hue: 320, category: 'AI', params: p(), ai: 'egirl' },
  { id: 'ai-grandpa', name: 'AI 老爷爷', emoji: '👴', hue: 35, category: 'AI', params: p(), ai: 'grandpa' },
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
  { id: 'hall', name: '大厅', emoji: '🏛️', hue: 200, category: '环境', params: p(0, 0, 65, 15) }
]

export interface Pad {
  id: string
  name: string
  emoji: string
  key: string
  freq: number
  category: string
}

export const SOUND_CATEGORIES = ['全部', '热门', '搞怪', '游戏', '动物', '环境', '我的']

export const PADS: Pad[] = [
  { id: 'clap', name: '掌声', emoji: '👏', key: 'q', freq: 220, category: '热门' },
  { id: 'laugh', name: '笑声', emoji: '😂', key: 'w', freq: 330, category: '搞怪' },
  { id: 'drum', name: '鼓点', emoji: '🥁', key: 'e', freq: 110, category: '热门' },
  { id: 'horn', name: '喇叭', emoji: '📯', key: 'r', freq: 440, category: '搞怪' },
  { id: 'bell', name: '铃声', emoji: '🔔', key: 'a', freq: 880, category: '环境' },
  { id: 'wow', name: '哇', emoji: '😮', key: 's', freq: 520, category: '搞怪' },
  { id: 'fail', name: '失败', emoji: '💥', key: 'd', freq: 160, category: '游戏' },
  { id: 'win', name: '胜利', emoji: '🏆', key: 'f', freq: 660, category: '游戏' }
]
