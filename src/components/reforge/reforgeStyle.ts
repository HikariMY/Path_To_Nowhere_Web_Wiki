import type { ReforgeNode, ReforgeNodeCategory, ReforgeStat } from '../../types/models'
import { nodeCategory, type ReforgeSlotDef } from '../../lib/reforge'

const MAJOR_COST = 5

/** สีจุดนำชื่อโหนดในไกด์และหลังบ้าน: Attribute = น้ำเงิน, Special = ม่วง, Special COST 5 ขึ้นไป = ทอง */
export function nodeRingColor(node: Pick<ReforgeNode, 'slot' | 'cost'>): string {
  if (nodeCategory(node) === 'attribute') return '#3b82f6'
  return node.cost >= MAJOR_COST ? '#f59e0b' : '#a855f7'
}

export const CATEGORY_LABEL: Record<ReforgeNodeCategory, string> = {
  attribute: 'Attribute Anchor',
  special: 'Special Effect Anchor',
}

export const ROMAN = ['I', 'II', 'III', 'IV'] as const

export function formatStat(s: ReforgeStat): string {
  const sign = s.value >= 0 ? '+' : ''
  return `${sign}${s.value}${s.unit === 'percent' ? '%' : ''}`
}

/** เช่น "Stage II · ล่างขวา" — ใช้ในแผงแอดมินและข้อความ error */
export const slotLabel = (def: Pick<ReforgeSlotDef, 'stage' | 'row' | 'side'>) =>
  `Stage ${ROMAN[def.stage - 1]} · ${def.row === 'top' ? 'บน' : 'ล่าง'}${def.side === 'a' ? 'ซ้าย' : 'ขวา'}`

export const displayName = (n: { name: string; name_th?: string }) => n.name_th || n.name

/** ชื่อ EX Anchor พร้อมเจ้าของ — ชื่อในข้อมูลมักขึ้นต้นด้วยชื่อตัวละครอยู่แล้ว ไม่ใส่ซ้ำ */
export const anchorLabel = (o: { character_name: string; anchor: { name: string; name_th?: string } }) => {
  const name = displayName(o.anchor)
  return name.startsWith(o.character_name) ? name : `${o.character_name}: ${name}`
}

const STAT_LABEL: Record<string, string> = {
  Attack: 'พลังโจมตี',
  'Attack Speed': 'ความเร็วโจมตี',
  'Crit DMG': 'ดาเมจคริติคอล',
  'Crit Rate': 'อัตราคริติคอล',
  DMG: 'ดาเมจ',
  Defense: 'พลังป้องกัน',
}

export const statLabel = (label: string) => STAT_LABEL[label] ?? label

const KIND_SUFFIX = / - (Reforge|Choice|Sublimation)(?= |$)/

/** ชื่อโหนดไม่เอาคำต่อท้ายชนิดของเกม เช่น "Mad Scissors - Choice" */
export const nodeName = (n: Pick<ReforgeNode, 'name' | 'name_th'>) => displayName(n).replace(KIND_SUFFIX, '')

/** โหนดสเตตัสล้วนบอกชื่อสเตตัสเป็นไทย โหนดพิเศษใช้ชื่อของมัน */
export const nodeTitle = (n: Pick<ReforgeNode, 'name' | 'name_th' | 'stats'>) =>
  n.stats?.length ? n.stats.map(s => statLabel(s.label)).join(', ') : nodeName(n)
