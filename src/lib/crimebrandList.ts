// ============================================================
// หน้ารวม Crimebrand — จัดกลุ่ม กรอง เรียง (logic ล้วน)
// ผลเสริมในฐานข้อมูลเป็นข้อความที่คนพิมพ์ ปนไทยอังกฤษ จึงจัดกลุ่มจากคำในข้อความ
// ============================================================

export interface CbEffect { piece: number; name: string; min: string; max: string }

export const EFFECT_KINDS = ['ATK', 'HP', 'ดาเมจ', 'คริติคอล', 'ความเร็ว', 'ป้องกัน', 'ฟื้นฟู'] as const
export type EffectKind = (typeof EFFECT_KINDS)[number]

export const SOURCE_GROUPS = ['Tide of Ashes', 'Echoes of Phantasm', 'Surveillance', 'Anomaly', 'Broken Frontline'] as const
export type SourceGroup = (typeof SOURCE_GROUPS)[number]

// ลำดับมีผล: "ลดความเสียหายที่ได้รับ" ต้องเป็นป้องกัน ไม่ใช่ดาเมจ
const KIND_RULES: readonly [RegExp, EffectKind][] = [
  [/speed|ความเร็ว/i, 'ความเร็ว'],
  [/crit|คริ/i, 'คริติคอล'],
  [/ลด|reduction|defen|ต้าน|ป้องกัน/i, 'ป้องกัน'],
  [/energy|recover|พลังงาน|รักษา|ฮิล|ฟื้นฟู/i, 'ฟื้นฟู'],
  [/damage|dmg|ดาเมจ|ความเสียหาย|ปกติ/i, 'ดาเมจ'],
  [/attack|พลังโจมตี/i, 'ATK'],
  [/^hp$|health|พลังชีวิต/i, 'HP'],
]

const SOURCE_RULES: readonly [RegExp, SourceGroup][] = [
  [/tide|toa/i, 'Tide of Ashes'],
  [/echoes of ph/i, 'Echoes of Phantasm'],
  [/surveillance/i, 'Surveillance'],
  [/anomal/i, 'Anomaly'],
  [/frontline/i, 'Broken Frontline'],
]

/** ชื่อ "-" ในฐานข้อมูล = ชิ้นนั้นไม่มีค่าเสริม */
export const hasEffect = (e: CbEffect | undefined): e is CbEffect => {
  const name = e?.name?.trim()
  return !!name && name !== '-'
}

export function readEffects(value: unknown): CbEffect[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((v: unknown) => {
    if (!v || typeof v !== 'object') return []
    const { piece, name, min, max } = v as Record<string, unknown>
    const text = (x: unknown) => (typeof x === 'string' ? x.trim() : '')
    return typeof piece === 'number' ? [{ piece, name: text(name), min: text(min), max: text(max) }] : []
  })
}

export function effectKind(name: string): EffectKind | null {
  return KIND_RULES.find(([rule]) => rule.test(name.trim()))?.[1] ?? null
}

export function sourceGroup(source: string | null): SourceGroup | null {
  return SOURCE_RULES.find(([rule]) => rule.test(source ?? ''))?.[1] ?? null
}

export interface BrandListItem {
  name: string
  rank: string
  source: string | null
  set_bonus: string | null
  effects: readonly CbEffect[]
  release_order: number
  /** ตัวละครที่ใช้ในบิลด์แนะนำ ไม่นับซ้ำ */
  users: readonly string[]
}

export type BrandSort = 'used' | 'latest' | 'name'
export interface BrandFilter {
  q: string
  rank: string
  kind: EffectKind | ''
  source: SourceGroup | ''
  sort: BrandSort
}
export const NO_FILTER: BrandFilter = { q: '', rank: '', kind: '', source: '', sort: 'used' }

const COMPARE: Record<BrandSort, (a: BrandListItem, b: BrandListItem) => number> = {
  used: (a, b) => b.users.length - a.users.length || b.release_order - a.release_order,
  latest: (a, b) => b.release_order - a.release_order,
  name: (a, b) => a.name.localeCompare(b.name, 'en'),
}

export function filterBrands<T extends BrandListItem>(list: readonly T[], f: BrandFilter): T[] {
  const q = f.q.trim().toLowerCase()
  return list
    .filter(b => (!q || `${b.name} ${b.set_bonus ?? ''}`.toLowerCase().includes(q))
      && (!f.rank || b.rank === f.rank)
      && (!f.kind || b.effects.some(e => hasEffect(e) && effectKind(e.name) === f.kind))
      && (!f.source || sourceGroup(b.source) === f.source))
    .sort(COMPARE[f.sort])
}

type BuildSlots = { character_id: string; slot1_cb_id: string | null; slot2_cb_id: string | null; slot3_cb_id: string | null }

/** Crimebrand id → ตัวละครที่มีบิลด์แนะนำใช้ชุดนั้น (ใส่หลายช่องหรือหลายบิลด์นับครั้งเดียว) */
export function usersByBrand(builds: readonly BuildSlots[]): Map<string, string[]> {
  const sets = new Map<string, Set<string>>()
  for (const b of builds) {
    for (const cb of [b.slot1_cb_id, b.slot2_cb_id, b.slot3_cb_id]) {
      if (cb) sets.set(cb, new Set([...(sets.get(cb) ?? []), b.character_id]))
    }
  }
  return new Map([...sets].map(([cb, users]) => [cb, [...users]]))
}
