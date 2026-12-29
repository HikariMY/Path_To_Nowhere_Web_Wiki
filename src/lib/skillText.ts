import type { CharacterSkill } from '../types/models'

// ============================================================
// คำอธิบายสกิล → ค่าตามเลเวล + ส่วนย่อย (ข้อความหลัก / เอฟเฟกต์เสริม)
// logic ล้วน ไม่แตะ React
//
// รูปแบบที่ใช้ในฐานข้อมูล
//   *(พลังโจมตี 360%)     กลุ่มตัวเลขที่ไฮไลต์
//   [Stun]                ชื่อเฉพาะของเกม
//   [Stun]: คำอธิบาย       ย่อหน้าอธิบายเอฟเฟกต์ จบเมื่อเจอบรรทัดว่างหรือเส้นคั่น
//   [[ ... {1} ... ]]     โหมดที่ผู้เขียนกำหนดช่องค่าเอง
// ============================================================

export const MAX_SKILL_LEVEL = 10

export type Inline = { kind: 'text' | 'num' | 'term'; text: string }

export type SkillSection =
  | { kind: 'text'; body: Inline[] }
  | { kind: 'effect'; name: string; note: string; body: Inline[]; scaled: boolean }

// ครอบค่าที่เปลี่ยนตามเลเวลไว้ระหว่างแยกส่วน (Private Use Area ไม่มีในข้อความจริง)
const OPEN = '\uE000'
const CLOSE = '\uE001'
const MARKS = /[\uE000\uE001]/g

/**
 * ดึง "ตัวเลขสเกล" ออกจากค่าของหนึ่งเลเวล คืนเป็นลำดับ (slot)
 *   "128%, 256%, 512%, 128%"            → ["128%","256%","512%","128%"]
 *   "ตัวคูณความเสียหายเพิ่มขึ้นเป็น 80%"   → ["80%"]
 * แต่ละช่วง (คั่นด้วย , หรือ |) เอาเลข % ตัวสุดท้าย ไม่มี % ก็เอาเลขตัวสุดท้าย
 */
export function levelSlotValues(levelText: string): string[] {
  if (!levelText) return []
  return levelText.split(/[,|]/).map(seg =>
    (seg.match(/\d+(?:\.\d+)?%/g) ?? seg.match(/\d+(?:\.\d+)?/g))?.at(-1) ?? '')
}

/** ข้อความของเลเวลนั้น — ว่าง = ยังไม่เปลี่ยนจากเลเวลก่อนหน้า */
export function levelText(levels: readonly string[] | undefined, level: number): string {
  for (let i = Math.min(level, levels?.length ?? 0) - 1; i >= 0; i--) {
    const t = levels?.[i]?.trim()
    if (t) return t
  }
  return ''
}

const wrap = (s: string) => OPEN + s + CLOSE

/** โหมดที่ผู้เขียนใส่ [[ ]] และ {1} / {} เอง */
function fillManual(description: string, values: readonly string[]): string {
  let seq = 0
  const fill = (text: string) => text.replace(/\{(\d*)\}/g, (raw, num: string) => {
    const value = values[num === '' ? seq++ : Number(num) - 1]
    return value || (num === '' ? '' : raw)
  })
  return description.split(/(\[\[[\s\S]*?\]\])/g)
    .map(part => (part.startsWith('[[') && part.endsWith(']]') ? wrap(fill(part.slice(2, -2))) : fill(part)))
    .join('')
}

/** หาเลขที่ไม่ใช่ส่วนท้ายของเลขอื่น (เช่นหา 20% ต้องไม่ได้จาก 120%) */
function indexOfNumber(text: string, num: string, from: number): number {
  let i = text.indexOf(num, from)
  while (i > 0 && /[\d.]/.test(text[i - 1])) i = text.indexOf(num, i + 1)
  return i
}

/**
 * แทนค่าเลเวลสูงสุดที่เขียนในคำอธิบายด้วยค่าของเลเวลที่เลือก
 * ทำกับคำอธิบายทั้งก้อนก่อนแยกส่วน เพราะค่าอาจอยู่ในย่อหน้าเอฟเฟกต์
 * หาเลขไม่เจอ = คงข้อความเดิม · matched บอกว่าจับคู่ได้กี่ค่า
 */
export function fillLevel(
  description: string,
  levels: readonly string[] | undefined,
  level: number,
): { text: string; matched: number } {
  const values = levelSlotValues(levelText(levels, level))
  if (description.includes('[[')) return { text: fillManual(description, values), matched: values.length }

  const written = levelSlotValues(levelText(levels, MAX_SKILL_LEVEL))
  let out = ''
  let cursor = 0
  let matched = 0
  written.forEach((num, k) => {
    if (!num) return
    const at = indexOfNumber(description, num, cursor)
    if (at < 0) return
    out += description.slice(cursor, at) + wrap(values[k] || num)
    cursor = at + num.length
    matched++
  })
  return { text: out + description.slice(cursor), matched }
}

const INLINE = /\*\(([^)]*)\)|\uE000([^\uE001]*)\uE001|\[([^\]\n]{1,60})\]/g

/** ข้อความหนึ่งช่วง → ชิ้นย่อย: กลุ่ม *( ) และค่าตามเลเวลเป็น num, [ชื่อ] เป็น term */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = []
  const push = (kind: Inline['kind'], raw: string) => {
    const clean = raw.replace(MARKS, '')
    if (clean) out.push({ kind, text: clean })
  }
  let cursor = 0
  for (const m of text.matchAll(INLINE)) {
    push('text', text.slice(cursor, m.index))
    if (m[1] !== undefined) push('num', `(${m[1]})`)
    else if (m[2] !== undefined) push('num', m[2])
    else push('term', m[3])
    cursor = m.index + m[0].length
  }
  push('text', text.slice(cursor))
  return out
}

const EFFECT = /^\s*(?:•\s*)?\[([^\]\n]{1,60})\]\s*(?:\(([^)\n]{1,40})\)\s*)?[:：]\s*(.*)$/
const RULE = /^\s*[-=_]{5,}\s*$/

/** แยกย่อหน้า "[ชื่อ]: ..." ออกเป็นเอฟเฟกต์ คงลำดับเดิม */
export function splitSections(text: string): SkillSection[] {
  type Block = { name?: string; note: string; lines: string[] }
  const blocks: Block[] = []
  let current: Block | null = null

  const open = (block: Block) => { blocks.push(block); current = block }
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const effect = EFFECT.exec(line)
    if (effect) open({ name: effect[1].replace(MARKS, ''), note: (effect[2] ?? '').replace(MARKS, ''), lines: [effect[3]] })
    else if (RULE.test(line)) current = null
    else if (!line.trim() && (current as Block | null)?.name) current = null
    else if (current) (current as Block).lines.push(line)
    else if (line.trim()) open({ note: '', lines: [line] })
  }

  return blocks.flatMap((b): SkillSection[] => {
    const raw = b.lines.join('\n').trim()
    if (!raw) return b.name ? [{ kind: 'text', body: [{ kind: 'term', text: b.name }] }] : []
    const body = parseInline(raw)
    return [b.name ? { kind: 'effect', name: b.name, note: b.note, body, scaled: raw.includes(OPEN) } : { kind: 'text', body }]
  })
}

export interface SkillView {
  sections: SkillSection[]
  /** ตัวเลขในคำอธิบายยังเป็นค่าเลเวลสูงสุด เพราะจับคู่กับค่าเลเวลไม่ได้ */
  unscaled: boolean
}

export function describeSkill(skill: Pick<CharacterSkill, 'description' | 'levels'>, level: number): SkillView {
  const { text, matched } = fillLevel(skill.description ?? '', skill.levels, level)
  return {
    sections: splitSections(text),
    unscaled: matched === 0 && level < MAX_SKILL_LEVEL && !!levelText(skill.levels, MAX_SKILL_LEVEL),
  }
}

/** "[A] 62% , [B] 93%" อ่านง่ายกว่าเป็นแถว — แยกไม่ได้คืนข้อความเดียว */
export function levelRows(text: string): { name: string; value: string }[] {
  const rows = text.split(/\s*,\s*(?=\[)/).map(p => /^\[([^\]]+)\]\s*(.+)$/.exec(p))
  if (rows.length < 2 || rows.some(r => !r)) return []
  return rows.map(r => ({ name: r![1], value: r![2] }))
}

export type SkillKind = 'normal' | 'ultimate' | 'passive'

/** tag แรกของสกิลบอกชนิด ข้อมูลมีทั้งไทยและอังกฤษ */
export function skillKind(tags: readonly string[] | undefined): SkillKind {
  const first = tags?.[0] ?? ''
  if (/อัลติ|ultimate/i.test(first)) return 'ultimate'
  if (/ปกติ|normal/i.test(first)) return 'normal'
  return 'passive'
}
