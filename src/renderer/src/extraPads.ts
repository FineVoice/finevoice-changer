import type { Pad } from './data'

type Opts = Pick<Pad, 'wave' | 'f1' | 'dur' | 'vol' | 'noise'>
type Row = [id: string, name: string, emoji: string, freq: number, opts?: Opts]

const group = (category: string, rows: Row[]): Pad[] =>
  rows.map(([id, name, emoji, freq, o]) => ({ id, name, emoji, key: '', freq, category, ...o }))

export const EXTRA_PADS: Pad[] = [
  ...group('热门', [
    ['cheer', '欢呼', '🥳', 1200, { noise: 'high', dur: 0.8, vol: 0.8 }],
    ['ding', '叮', '🛎️', 1320, { dur: 0.6 }],
    ['whoosh', '嗖', '💨', 1500, { noise: 'low', dur: 0.4 }],
    ['pop', '啵', '🫧', 600, { f1: 200, dur: 0.12 }],
    ['snap', '响指', '🫰', 5000, { noise: 'high', dur: 0.06 }],
    ['coin', '金币', '🪙', 988, { wave: 'square', f1: 1319, dur: 0.25, vol: 0.5 }],
    ['tada', '当当', '🎊', 523, { wave: 'triangle', f1: 1046, dur: 0.5 }],
    ['kiss', '亲亲', '😘', 800, { f1: 1600, dur: 0.1 }],
    ['bonk', '敲头', '🔨', 300, { f1: 100, dur: 0.15, vol: 1.5 }],
    ['chime', '风铃', '🎐', 2093, { dur: 1 }]
  ]),
  ...group('搞怪', [
    ['boing', '弹簧', '🪀', 200, { f1: 800, dur: 0.4 }],
    ['squeak', '吱吱', '🐭', 2000, { wave: 'square', f1: 2600, dur: 0.12, vol: 0.4 }],
    ['toot', '噗噗', '🎈', 90, { wave: 'sawtooth', f1: 60, dur: 0.4 }],
    ['slide', '滑哨', '🎶', 1500, { f1: 300, dur: 0.5 }],
    ['honk', '鹅叫', '🦢', 350, { wave: 'sawtooth', f1: 300, dur: 0.3 }],
    ['bubble', '吐泡泡', '🫧', 400, { f1: 900, dur: 0.15 }],
    ['cartoon', '卡通跑', '🏃', 300, { wave: 'triangle', f1: 900, dur: 0.3 }],
    ['dizzy', '晕', '😵', 600, { wave: 'triangle', f1: 300, dur: 0.7 }],
    ['hiccup', '打嗝', '🤭', 150, { f1: 250, dur: 0.15 }]
  ]),
  ...group('游戏', [
    ['levelup', '升级', '⬆️', 400, { wave: 'square', f1: 800, dur: 0.35, vol: 0.5 }],
    ['gameover', '游戏结束', '💀', 300, { wave: 'sawtooth', f1: 60, dur: 1 }],
    ['jump', '跳跃', '🦘', 300, { wave: 'square', f1: 700, dur: 0.2, vol: 0.5 }],
    ['hit', '受击', '🥊', 800, { noise: 'low', dur: 0.15, vol: 1.5 }],
    ['sword', '挥剑', '⚔️', 3000, { noise: 'high', dur: 0.25 }],
    ['pickup', '拾取', '💎', 800, { wave: 'square', f1: 1600, dur: 0.15, vol: 0.5 }],
    ['shoot', '射击', '🔫', 900, { wave: 'sawtooth', f1: 100, dur: 0.2 }],
    ['heal', '治疗', '💚', 500, { f1: 1000, dur: 0.5 }],
    ['warning', '警报', '🚨', 700, { wave: 'square', f1: 500, dur: 0.6, vol: 0.5 }],
    ['select', '选择', '🎮', 1000, { wave: 'square', dur: 0.08, vol: 0.4 }]
  ]),
  ...group('动物', [
    ['meow', '猫叫', '🐱', 500, { wave: 'triangle', f1: 900, dur: 0.5 }],
    ['dog', '狗叫', '🐶', 400, { wave: 'sawtooth', f1: 200, dur: 0.2, vol: 0.7 }],
    ['bird', '鸟鸣', '🐦', 2500, { f1: 3500, dur: 0.15 }],
    ['cow', '牛叫', '🐮', 120, { wave: 'sawtooth', f1: 90, dur: 1 }],
    ['duck', '鸭子', '🦆', 500, { wave: 'sawtooth', f1: 350, dur: 0.25 }],
    ['frog', '青蛙', '🐸', 200, { wave: 'square', f1: 120, dur: 0.2, vol: 0.5 }],
    ['owl', '猫头鹰', '🦉', 400, { f1: 350, dur: 0.6 }],
    ['wolf', '狼嚎', '🐺', 300, { f1: 800, dur: 1.2 }],
    ['pig', '猪叫', '🐷', 250, { wave: 'sawtooth', f1: 150, dur: 0.4 }],
    ['rooster', '公鸡', '🐔', 400, { wave: 'sawtooth', f1: 900, dur: 0.7 }],
    ['cricket', '蟋蟀', '🦗', 4500, { wave: 'square', dur: 0.1, vol: 0.3 }],
    ['bee', '蜜蜂', '🐝', 220, { wave: 'sawtooth', dur: 0.6, vol: 0.4 }]
  ]),
  ...group('环境', [
    ['ocean', '海浪', '🌊', 400, { noise: 'low', dur: 2 }],
    ['fire', '篝火', '🔥', 2500, { noise: 'high', dur: 1.5, vol: 0.5 }],
    ['stream', '溪流', '🏞️', 2000, { noise: 'high', dur: 2, vol: 0.4 }],
    ['ticktock', '钟摆', '🕰️', 900, { wave: 'square', dur: 0.06, vol: 0.5 }],
    ['door', '关门', '🚪', 300, { noise: 'low', dur: 0.3, vol: 2 }],
    ['footstep', '脚步', '👣', 500, { noise: 'low', dur: 0.12, vol: 1.5 }],
    ['siren', '警笛', '🚓', 600, { wave: 'sawtooth', f1: 900, dur: 1.2, vol: 0.5 }],
    ['church', '钟声', '⛪', 440, { dur: 2 }]
  ]),
  ...group('梗音效', [
    ['bruh', '呃', '😑', 150, { f1: 100, dur: 0.5 }],
    ['oof', '哎哟', '😖', 300, { wave: 'square', f1: 150, dur: 0.25, vol: 0.6 }],
    ['dramatic', '戏剧冲击', '🎬', 110, { wave: 'sawtooth', f1: 80, dur: 1.2 }],
    ['awkward', '尴尬', '😬', 300, { wave: 'triangle', f1: 250, dur: 0.8 }],
    ['ominous', '不祥', '🌑', 55, { wave: 'sawtooth', dur: 1.5 }],
    ['wompwomp', '失败号', '😞', 220, { wave: 'triangle', f1: 110, dur: 0.8 }],
    ['scratch', '唱片刮擦', '📀', 1500, { noise: 'high', dur: 0.3 }]
  ]),
  ...group('鼓组', [
    ['kick2', '重底鼓', '🦶', 120, { f1: 35, dur: 0.5, vol: 2.2 }],
    ['rim', '边击', '🪵', 1800, { wave: 'square', dur: 0.04, vol: 0.5 }],
    ['handclap', '拍手声', '👏', 1500, { noise: 'high', dur: 0.12 }],
    ['crash', '吊镲', '💿', 4000, { noise: 'high', dur: 1.2, vol: 0.8 }],
    ['ride', '叮叮镲', '🔆', 6000, { noise: 'high', dur: 0.6, vol: 0.5 }],
    ['tomlow', '低音通鼓', '🪘', 140, { f1: 60, dur: 0.5, vol: 1.8 }],
    ['cowbell', '牛铃', '🐄', 800, { wave: 'square', dur: 0.25, vol: 0.5 }],
    ['conga', '康加鼓', '🥁', 330, { f1: 250, dur: 0.25, vol: 1.3 }],
    ['tambourine', '铃鼓', '🔔', 8000, { noise: 'high', dur: 0.3, vol: 0.6 }]
  ]),
  ...group('科幻 / UI', [
    ['alarm', '红色警报', '🚨', 900, { wave: 'square', f1: 400, dur: 0.6, vol: 0.5 }],
    ['teleport', '传送', '🌀', 200, { f1: 2000, dur: 0.5 }],
    ['warp', '曲速', '🚀', 80, { wave: 'sawtooth', f1: 1200, dur: 1, vol: 0.5 }],
    ['robot', '机器人', '🤖', 150, { wave: 'square', f1: 100, dur: 0.3, vol: 0.5 }],
    ['beep', '滴', '🔹', 1000, { dur: 0.12 }],
    ['error', '错误提示', '⛔', 200, { wave: 'square', dur: 0.25, vol: 0.5 }],
    ['success', '成功提示', '✅', 880, { f1: 1320, dur: 0.25 }],
    ['unlock', '解锁', '🔓', 500, { wave: 'triangle', f1: 1500, dur: 0.3 }],
    ['hum', '嗡鸣', '🔋', 60, { wave: 'sawtooth', dur: 1.2, vol: 0.6 }]
  ])
]
