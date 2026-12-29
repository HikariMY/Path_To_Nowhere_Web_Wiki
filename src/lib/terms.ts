import { COMMON_TERMS, TERM_ALIASES } from './commonTerms'
import { parseReforge } from './reforge'
import type { Character, CharacterSkill, ShackleBreak } from '../types/models'
import { MAX_SKILL_LEVEL, describeSkill, parseInline, skillKind, splitSections, type Inline, type SkillSection } from './skillText'

// ============================================================
// ชื่อที่ถูกอ้างถึงในคำอธิบาย → ที่มาของมัน (สกิล เอฟเฟกต์ของสกิล หรือแท็กกลาง)
// logic ล้วน ไม่แตะ React
// ============================================================

export interface TermSource {
  name: string
  /** เช่น "สกิลติดตัว 1" "Shackle 3" หรือ "Reforge ขั้น 2" */
  slot: string
  icon_url?: string
  /** ตัวเลขเปลี่ยนตามเลเวลสกิล ในหน้าต่างใช้ค่าเลเวลสูงสุด */
  leveled?: boolean
}

export interface TermEntry {
  title: string
  /** effect = มีคำอธิบายของตัวเอง · skill = ทั้งสกิลหรือโหนด · mention = ไม่มีคำอธิบายแยก มีแต่ที่ที่พูดถึง · common = สถานะทั่วไปของเกม */
  kind: 'effect' | 'skill' | 'mention' | 'common'
  source: TermSource
  sections: SkillSection[]
}

export type TermHit = { entry: TermEntry; tag?: string } | { entry?: undefined; tag: string }

export interface TermIndex {
  find: (term: string) => TermHit | null
  /** แยกชื่อที่เขียนไว้เฉย ๆ โดยไม่มีวงเล็บเหลี่ยม · slots = นับคำว่าอัลติเมท สกิลติดตัว 1 ด้วย */
  link: (parts: readonly Inline[], slots?: boolean) => Inline[]
}

type TermCharacter = Pick<Character, 'name'> & { skills: unknown; shackles: unknown; exclusive_crimebrand: unknown; overview_cards: unknown; reforge?: unknown }
/** kind skill = 4 ช่องสกิล · node = โหนด Reforge ที่มีผลเป็นข้อความ */
interface Block { source: TermSource; sections: SkillSection[]; kind: 'skill' | 'node' | 'other' }

/** ชื่อสั้นกว่านี้ชนกับคำอื่นง่าย ลิงก์เฉพาะตอนอยู่ในวงเล็บเหลี่ยม */
const MIN_PLAIN = 4
const SLOT = /สกิลติดตัว(?:ที่)?\s*[12]|Passive\s*[12]|อัลติเมท|โจมตีปกติ/gi

/** "Mist Veil - Reforge" → "Mist Veil" */
const reforgeName = (n: { name: string }): string => n.name.replace(/\s+-\s+(?:Reforge|Choice)$/i, '')

const keyOf = (s: string): string => s.trim().toLowerCase()

/** รูปอื่นของชื่อเดียวกัน: "ไทย (English)" · "A / B" · "Burn Damage" · พหูพจน์ · "Shattered Blade - Augustus" */
function variants(term: string): string[] {
  const inside = [...term.matchAll(/\(([^)]+)\)/g)].map(m => m[1])
  const pieces = [term, ...(TERM_ALIASES[term.trim()] ? [TERM_ALIASES[term.trim()]] : []), term.replace(/\s*\([^)]*\)/g, ''), ...inside, ...term.split(/\s+\/\s+/), term.split(/\s+-\s+/)[0]]
  return [...new Set([...pieces, ...pieces.map(p => p.replace(/\s+(?:Damage|DMG)$/i, '')), ...pieces.map(p => p.replace(/s$/, '')), ...pieces.map(p => `${p}s`)].map(keyOf))]
    .filter(Boolean)
}

/** คำบอกช่องสกิล → ลำดับช่อง 0-3 · null = ไม่ใช่คำบอกช่อง */
function slotIndex(term: string): number | null {
  const t = keyOf(term)
  if (t === 'โจมตีปกติ') return 0
  if (t === 'อัลติเมท') return 1
  const passive = /^(?:สกิลติดตัว(?:ที่)?|passive)\s*([12])$/.exec(t)
  return passive ? Number(passive[1]) + 1 : null
}

function slotLabel(skill: CharacterSkill): string {
  const kind = skillKind(skill.tags)
  if (kind === 'normal') return 'โจมตีปกติ'
  if (kind === 'ultimate') return 'อัลติเมท'
  const n = /\d/.exec(skill.tags?.[0] ?? '')
  return n ? `สกิลติดตัว ${n[0]}` : 'สกิลติดตัว'
}

type Place = Pick<TermSource, 'name' | 'slot'>

// ที่อยู่ของข้อความแต่ละชนิด ต้องตรงกับที่หน้าเว็บส่งเข้ามาเป็น from
const EXCLUSIVE_SLOT = 'Crimebrand เฉพาะตัว'
export const skillPlace = (s: CharacterSkill): Place => ({ name: s.name, slot: slotLabel(s) })
export const shacklePlace = (s: ShackleBreak): Place => ({ name: s.name || `Shackle ${s.stage}`, slot: `Shackle ${s.stage}` })
export const nodePlace = (n: { name: string; slot: string }): Place => ({ name: reforgeName(n), slot: `Reforge ขั้น ${n.slot[1]}` })
export const exclusivePlace = (name: string): Place => ({ name, slot: EXCLUSIVE_SLOT })
export const overviewPlace = (title: string): Place => ({ name: title, slot: '' })

export const placeKey = (p: Place): string => `${p.slot}|${p.name}`
/** เอฟเฟกต์นับตามชื่อตัวเอง อย่างอื่นนับตามที่ที่มันอยู่ */
export const entryKey = (e: TermEntry): string =>
  e.kind === 'effect' || e.kind === 'common' ? `${e.kind}|${e.title}` : placeKey(e.source)

function blocksOf(c: TermCharacter): Block[] {
  const skills = (c.skills as CharacterSkill[] | null) ?? []
  const shackles = (c.shackles as ShackleBreak[] | null) ?? []
  const exclusive = c.exclusive_crimebrand as { name?: string; description?: string; image_url?: string } | null
  const overview = (c.overview_cards as { title: string; content: string }[] | null) ?? []
  const nodes = (parseReforge(c.reforge)?.nodes ?? []).filter(n => !n.stats?.length && (n.description_th || n.description))
  return [
    ...skills.map((s): Block => ({
      source: { ...skillPlace(s), icon_url: s.icon_url, leveled: (s.levels ?? []).some(Boolean) }, kind: 'skill', sections: describeSkill(s, MAX_SKILL_LEVEL).sections,
    })),
    ...shackles.map((s): Block => ({
      source: { ...shacklePlace(s), icon_url: s.icon_url }, kind: 'other', sections: splitSections(s.bonus_th || s.bonus || ''),
    })),
    ...nodes.map((n): Block => ({
      source: { ...nodePlace(n), icon_url: n.icon_url }, kind: 'node', sections: splitSections(n.description_th || n.description || ''),
    })),
    ...(exclusive?.name && exclusive.description
      ? [{ source: { ...exclusivePlace(exclusive.name), icon_url: exclusive.image_url }, kind: 'other' as const, sections: splitSections(exclusive.description) }]
      : []),
    ...overview.map((o): Block => ({ source: overviewPlace(o.title), kind: 'other', sections: splitSections(o.content ?? '') })),
  ]
}

const setOnce = (map: Map<string, TermEntry>, name: string, entry: TermEntry) => {
  if (!map.has(keyOf(name))) map.set(keyOf(name), entry)
}

const COMMON = new Map(Object.entries(COMMON_TERMS).map(([title, text]): [string, TermEntry] =>
  [keyOf(title), { title, kind: 'common', source: { name: title, slot: '' }, sections: splitSections(text) }]))

function entriesOf(blocks: readonly Block[], owner: string): Map<string, TermEntry> {
  const map = new Map<string, TermEntry>()
  for (const b of blocks) {
    for (const s of b.sections) {
      if (s.kind === 'effect' && s.body.length > 0) setOnce(map, s.name, { title: s.name, kind: 'effect', source: b.source, sections: [{ ...s, kind: 'text' }] })
    }
  }
  // "Burn - Hestia" ในหน้า Hestia คือความหมายของ Burn ด้วย
  const suffix = ` - ${owner}`
  for (const e of [...map.values()]) if (e.title.endsWith(suffix)) setOnce(map, e.title.slice(0, -suffix.length), e)
  // เรียงสกิลมาก่อนโหนด โหนด Reforge มักใช้ชื่อเดียวกับสกิลที่มันเสริม
  for (const b of [...blocks.filter(x => x.kind === 'skill'), ...blocks.filter(x => x.kind === 'node')]) setOnce(map, b.source.name, { title: b.source.name, kind: 'skill', source: b.source, sections: b.sections })
  // ชื่อที่ไม่มีใครอธิบายแยกไว้ อย่างน้อยพาไปดูที่ที่พูดถึง (สกิลก่อน)
  for (const b of blocks) {
    for (const s of b.sections) {
      for (const part of s.body) {
        if (part.kind === 'term') setOnce(map, part.text, { title: part.text, kind: 'mention', source: b.source, sections: [s] })
      }
    }
  }
  return map
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function plainPattern(names: readonly string[]): RegExp | null {
  const usable = [...new Set(names)].filter(n => n.length >= MIN_PLAIN).sort((a, b) => b.length - a.length)
  return usable.length > 0 ? new RegExp(`(?<![A-Za-z])(?:${usable.map(escape).join('|')})(?![A-Za-z])`, 'g') : null
}

export function buildTermIndex(character: TermCharacter, tags: readonly string[]): TermIndex {
  const blocks = blocksOf(character)
  const entries = entriesOf(blocks, character.name)
  const skills = blocks.filter(b => b.kind === 'skill')
  const tagByKey = new Map(tags.map(t => [keyOf(t), t]))
  const own = [...entries.values()].filter(e => e.kind !== 'mention' && !character.name.includes(e.title)).map(e => e.title)
  const pattern = plainPattern([...own, ...tags])

  const find = (term: string): TermHit | null => {
    const slot = slotIndex(term)
    if (slot !== null) {
      const b = skills[slot]
      return b ? { entry: { title: b.source.name, kind: 'skill', source: b.source, sections: b.sections } } : null
    }
    const keys = variants(term)
    const tag = keys.map(k => tagByKey.get(k)).find(t => t !== undefined)
    const known = keys.map(k => entries.get(k)).filter(e => e !== undefined)
    const entry = known.find(e => e.kind !== 'mention') ?? keys.map(k => COMMON.get(k)).find(e => e !== undefined) ?? (tag ? undefined : known[0])
    if (entry) return { entry, tag }
    return tag ? { tag } : null
  }

  const link = (parts: readonly Inline[], slots = false): Inline[] => {
    // ชื่อเดิมซ้ำในย่อหน้าเดียวกันขีดเส้นใต้แค่ครั้งแรก
    const seen = new Set(parts.flatMap(p => (p.kind === 'term' ? [keyOf(p.text)] : [])))
    const split = (text: string, by: RegExp | null): Inline[] => {
      if (!by) return [{ kind: 'text', text }]
      const out: Inline[] = []
      let cursor = 0
      for (const m of text.matchAll(by)) {
        if (seen.has(keyOf(m[0])) || !find(m[0])) continue
        seen.add(keyOf(m[0]))
        if (m.index > cursor) out.push({ kind: 'text', text: text.slice(cursor, m.index) })
        out.push({ kind: 'term', text: m[0] })
        cursor = m.index + m[0].length
      }
      return cursor < text.length ? [...out, { kind: 'text', text: text.slice(cursor) }] : out
    }
    const pass = (list: readonly Inline[], by: RegExp | null) => list.flatMap(p => (p.kind === 'text' ? split(p.text, by) : [p]))
    const named = pass(parts, pattern)
    return slots ? pass(named, SLOT) : named
  }

  return { find, link }
}

/** ข้อความดิบ → ชิ้นที่ลิงก์แล้ว */
export const linkText = (index: TermIndex, text: string, slots = true): Inline[] => index.link(parseInline(text), slots)
