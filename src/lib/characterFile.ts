import { ALIGNMENT_LABEL } from './constants'
import type { Character } from '../types/models'

// ============================================================
// หน้าแฟ้มตัวละคร — logic ล้วน ไม่แตะ React / Supabase
// ============================================================

// ---- หน้าย่อยและลิงก์ ------------------------------------------

export const SECTIONS = [
  { id: 'info', label: 'ประวัติ' },
  { id: 'skills', label: 'สกิล' },
  { id: 'shackles', label: 'Shackles' },
  { id: 'crimebrand', label: 'Crimebrand' },
  { id: 'reforge', label: 'Reforge' },   // เฉพาะตัวละครที่มีข้อมูล Reforge
  { id: 'class', label: 'คลาสเดียวกัน' },
  { id: 'guides', label: 'ไกด์' },
] as const

export type SectionId = (typeof SECTIONS)[number]['id']

const isSection = (v: string | null): v is SectionId => SECTIONS.some(s => s.id === v)

export const visibleSections = (hasReforge: boolean) => SECTIONS.filter(s => s.id !== 'reforge' || hasReforge)

/**
 * หน้าที่ต้องเปิดจาก URL
 * ลิงก์เก่า ?build= / ?ex= (แชร์ build) ไม่มี ?tab= จึงต้องเปิด Reforge ให้เอง
 */
export function sectionFromParams(params: URLSearchParams, hasReforge: boolean): SectionId {
  const tab = params.get('tab')
  const wanted = isSection(tab) ? tab : params.has('build') ? 'reforge' : 'info'
  return wanted === 'reforge' && !hasReforge ? 'info' : wanted
}

/** query ของลิงก์ไปหน้าย่อย — คง build ที่จัดไว้ใน URL ไม่ให้หายตอนสลับหน้า */
export function sectionSearch(params: URLSearchParams, section: SectionId): string {
  const next = new URLSearchParams(params)
  if (section !== 'guides') next.delete('src')
  if (section === 'info' && !next.has('build')) next.delete('tab')
  else next.set('tab', section)
  const query = next.toString()
  return query ? `?${query}` : ''
}

// ---- สเตตัส ----------------------------------------------------

export const FILE_STATS = [
  { key: 'health', label: 'HP' },
  { key: 'attack', label: 'ATK' },
  { key: 'defense', label: 'DEF' },
  { key: 'magic_resistance', label: 'RES' },
] as const

export type StatKey = (typeof FILE_STATS)[number]['key'] | 'attack_speed' | 'block'
export type StatEnd = 'min' | 'max'   // Lv.1 / Lv.90

export type RosterCharacter = Pick<
  Character,
  'id' | 'slug' | 'name' | 'rarity' | 'job_class' | 'stats' | 'is_unreleased'
  | 'portrait_url' | 'portrait_pos' | 'portrait_zoom' | 'release_order' | 'ability_tags'
>

/** ข้อความในช่องสเตตัสตามที่กรอก — ไม่มีข้อมูล = ว่าง */
export function statText(stats: unknown, key: StatKey, end: StatEnd): string {
  const pair = (stats as Record<string, Record<string, unknown>> | null)?.[key]
  const value = pair?.[end]
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''
}

export function statValue(stats: unknown, key: StatKey, end: StatEnd): number | null {
  const text = statText(stats, key, end).replace(/,/g, '')
  const value = Number(text)
  return text !== '' && Number.isFinite(value) ? value : null
}

/** คลาสและแรงก์เดียวกัน — ตัวที่ยังไม่ออกไม่นับ ยกเว้นตัวที่กำลังเปิดดู */
export function statPeers(roster: readonly RosterCharacter[], self: Pick<RosterCharacter, 'id' | 'job_class' | 'rarity'>) {
  return roster.filter(c => c.job_class === self.job_class && c.rarity === self.rarity && (!c.is_unreleased || c.id === self.id))
}

/** อันดับในกลุ่ม (ค่าเท่ากันได้อันดับเดียวกัน) และสัดส่วนเทียบกับคนที่สูงสุด */
export function statStanding(value: number, peers: readonly RosterCharacter[], key: StatKey, end: StatEnd) {
  const values = peers.map(p => statValue(p.stats, key, end)).filter(v => v !== null)
  const top = Math.max(value, ...values)
  return { place: values.filter(v => v > value).length + 1, share: top > 0 ? value / top : 0 }
}

// ---- วัสดุ -----------------------------------------------------

export interface Material { name: string; image_url: string; amount: string }
export interface MaterialStep { label: string; items: Material[] }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const text = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v) : '')

/** characters.materials → ขั้นที่มีของจริง (แถวที่ไม่มีภาพคือช่องที่ยังไม่ได้กรอก) */
export function materialSteps(raw: unknown): MaterialStep[] {
  if (!isRecord(raw)) return []
  return [raw.rank_up, raw.skills].flatMap(group => (Array.isArray(group) ? group : [])).filter(isRecord).map(step => ({
    label: text(step.label),
    items: (Array.isArray(step.items) ? step.items : []).filter(isRecord)
      .map(m => ({ name: text(m.name), image_url: text(m.image_url), amount: text(m.amount) }))
      .filter(m => m.image_url),
  })).filter(step => step.items.length > 0)
}

const UNIT: Record<string, number> = { k: 1e3, m: 1e6 }

/** "12k" → 12000 · อ่านไม่ออก = null */
export function parseAmount(amount: string): number | null {
  const m = /^([\d.]+)\s*([km])?$/i.exec(amount.trim().replace(/,/g, ''))
  if (!m || !Number.isFinite(Number(m[1]))) return null
  return Number(m[1]) * (UNIT[(m[2] ?? '').toLowerCase()] ?? 1)
}

/** รวมทุกขั้น — มีจำนวนที่อ่านไม่ออกแม้ช่องเดียวคืน null เพราะยอดรวมจะผิด */
export function materialTotals(steps: readonly MaterialStep[]): { name: string; image_url: string; total: number }[] | null {
  const totals = new Map<string, { name: string; image_url: string; total: number }>()
  for (const item of steps.flatMap(s => s.items)) {
    const amount = parseAmount(item.amount)
    if (amount === null) return null
    const prev = totals.get(item.image_url)
    totals.set(item.image_url, { name: item.name || prev?.name || '', image_url: item.image_url, total: (prev?.total ?? 0) + amount })
  }
  return [...totals.values()]
}

// ---- รายชื่อรอบตัวละคร ------------------------------------------

/** ตัวที่ออกก่อนและหลังตัวนี้ — roster เรียงใหม่ไปเก่า */
export function neighbours(roster: readonly RosterCharacter[], id: string) {
  const at = roster.findIndex(c => c.id === id)
  return at < 0 ? { newer: null, older: null } : { newer: roster[at - 1] ?? null, older: roster[at + 1] ?? null }
}

const RANKS = ['S', 'A', 'B', 'C']

/** คนอื่นในคลาส แยกตามแรงก์ แรงก์เดียวกับตัวนี้ขึ้นก่อน */
export function classmates(roster: readonly RosterCharacter[], self: Pick<RosterCharacter, 'id' | 'job_class' | 'rarity'>) {
  const order = [self.rarity, ...RANKS.filter(r => r !== self.rarity)]
  return order.map(rank => ({
    rank,
    list: roster.filter(c => c.job_class === self.job_class && c.rarity === rank && c.id !== self.id),
  })).filter(g => g.list.length > 0)
}

export const alignmentName = (c: Pick<Character, 'faction'>): string => ALIGNMENT_LABEL[c.faction] ?? c.faction
