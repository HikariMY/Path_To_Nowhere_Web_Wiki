import type { CSSProperties } from 'react'

// สีของ ability tag: [hue, saturation%] — ชนิดความเสียหายกับ tag สนับสนุนของมันใช้สีเดียวกัน
const TAG_HUE: Record<string, readonly [number, number]> = {
  'Physical DMG': [24, 85],
  'Magic DMG': [268, 85],
  'True DMG': [48, 20],
  'Core DMG': [350, 80],
  'Normal Attack DMG': [36, 75],
  'Skill DMG': [212, 85],
  'Summons': [165, 60],
  'DMG Absorption': [200, 35],
  'Life Loss': [356, 85],
  'Burn': [14, 95],
  'Electrocution': [52, 95],
  'M-Value': [300, 65],
  'Weakspot': [338, 85],
  'Umbra Core': [256, 55],
  'Shattered Blade': [190, 50],
  'A.S. Tech': [44, 85],
  'Overlimit Value': [8, 85],
  'Windgnaw': [150, 50],
  'Frostbite': [195, 90],
  'Spirituality': [285, 60],
  'Attack Support': [10, 80],
  'Physical DMG Support': [24, 85],
  'Magic DMG Support': [268, 85],
  'True DMG Support': [48, 20],
  'Elemental DMG Support': [176, 70],
  'Normal Attack DMG Support': [36, 75],
  'Skill DMG Support': [212, 85],
  'CRIT Support': [330, 80],
  'Attack Speed Support': [86, 65],
  'Summons Support': [165, 60],
  'Energy Recovery': [184, 80],
  'Special Energy Recovery': [184, 80],
  'Chief Energy Recovery': [184, 80],
  'Defense Support': [220, 60],
  'Healing Support': [140, 65],
  'Shield Support': [204, 75],
  'Special Support': [310, 55],
  'Fear': [280, 60],
  'Stun': [55, 80],
  'Petrification': [34, 30],
  'Freeze': [195, 90],
  'Special Control': [245, 75],
  'Slow Down': [226, 55],
  'Dispel': [172, 55],
  'Purify': [158, 65],
  'Revival': [128, 60],
  'Damage Sharing': [320, 45],
  'Control Immunity': [232, 60],
  'Lethality Immunity': [0, 70],
  'Invisibility Removal': [62, 55],
}

// tag ที่แอดมินเพิ่มเองและยังไม่มีสี = เทาอมน้ำเงิน
const DEFAULT_HUE = [220, 20] as const

export type TagKind = 'damage' | 'support' | 'control' | 'effect'

const CONTROL_TAGS = new Set(['Fear', 'Stun', 'Petrification', 'Freeze', 'Special Control', 'Slow Down'])

export function tagHue(tag: string): { h: number; s: number } {
  const [h, s] = TAG_HUE[tag] ?? DEFAULT_HUE
  return { h, s }
}

export function tagKind(tag: string): TagKind {
  if (/(Support|Recovery)$/.test(tag)) return 'support'
  if (/(DMG|Summons|Absorption)$/.test(tag)) return 'damage'
  return CONTROL_TAGS.has(tag) ? 'control' : 'effect'
}

/** ส่งสีของแท็กให้ CSS ผ่านตัวแปร --h และ --s */
export const tagStyle = (tag: string): CSSProperties => {
  const { h, s } = tagHue(tag)
  return { '--h': h, '--s': `${s}%` } as CSSProperties
}
