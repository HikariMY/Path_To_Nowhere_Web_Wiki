import { FILE_STATS, statValue, type StatKey } from './characterFile'
import type { SiteCharacter } from './siteRoster'

// ============================================================
// ตัวกรองหน้ารวมตัวละคร — เก็บใน URL ทั้งหมด จึงแชร์ลิงก์และกดย้อนกลับได้
// ?q= &rank=S &class=guard &alignment=justice &tag=Burn&tag=Stun &reforge=1 &view=table &sort=attack &dir=asc
// ============================================================

export const SORT_LABEL = {
  latest: 'ล่าสุด', name: 'ชื่อ', health: 'HP', attack: 'ATK', defense: 'DEF', magic_resistance: 'RES',
} as const
export type SortKey = keyof typeof SORT_LABEL
export type SortDir = 'asc' | 'desc'

export interface RosterFilter {
  q: string
  rank: string
  jobClass: string
  alignment: string
  tags: readonly string[]
  reforge: boolean
  view: 'card' | 'table'
  sort: SortKey
  dir: SortDir
}

const isSort = (v: string | null): v is SortKey => v !== null && Object.hasOwn(SORT_LABEL, v)
export const naturalDir = (sort: SortKey): SortDir => (sort === 'name' ? 'asc' : 'desc')
export const isStatSort = (sort: SortKey): sort is SortKey & StatKey => sort !== 'latest' && sort !== 'name'

export function readFilter(params: URLSearchParams): RosterFilter {
  const rawSort = params.get('sort')
  const sort = isSort(rawSort) ? rawSort : 'latest'
  const dir = params.get('dir')
  return {
    q: params.get('q') ?? '',
    rank: params.get('rank') ?? '',
    jobClass: params.get('class') ?? '',
    alignment: params.get('alignment') ?? '',
    tags: params.getAll('tag'),
    reforge: params.get('reforge') === '1',
    view: params.get('view') === 'table' ? 'table' : 'card',
    sort,
    dir: dir === 'asc' || dir === 'desc' ? dir : naturalDir(sort),
  }
}

/** ค่าเริ่มต้นไม่ใส่ใน URL ลิงก์จะได้สั้น */
export function writeFilter(f: RosterFilter): URLSearchParams {
  const params = new URLSearchParams()
  const put = (key: string, value: string) => { if (value) params.set(key, value) }
  put('q', f.q)
  put('rank', f.rank)
  put('class', f.jobClass)
  put('alignment', f.alignment)
  f.tags.forEach(t => params.append('tag', t))
  put('reforge', f.reforge ? '1' : '')
  put('view', f.view === 'table' ? 'table' : '')
  put('sort', f.sort === 'latest' ? '' : f.sort)
  put('dir', f.dir === naturalDir(f.sort) ? '' : f.dir)
  return params
}

export const clearFilter = (f: RosterFilter): RosterFilter =>
  ({ ...f, q: '', rank: '', jobClass: '', alignment: '', tags: [], reforge: false })

export const abilityTagsOf = (c: Pick<SiteCharacter, 'ability_tags'>): string[] => c.ability_tags ?? []

function matches(c: SiteCharacter, f: RosterFilter): boolean {
  const q = f.q.trim().toLowerCase()
  return (!q || c.name.toLowerCase().includes(q) || (c.tags ?? []).some(code => code.toLowerCase().includes(q)))
    && (!f.rank || c.rarity === f.rank)
    && (!f.jobClass || c.job_class === f.jobClass)
    && (!f.alignment || c.faction === f.alignment)
    && (!f.reforge || c.has_reforge)
    && f.tags.every(t => abilityTagsOf(c).includes(t))
}

function compare(a: SiteCharacter, b: SiteCharacter, sort: SortKey): number {
  if (sort === 'name') return a.name.localeCompare(b.name, 'en')
  if (sort === 'latest') return (a.release_order ?? 0) - (b.release_order ?? 0)
  return (statValue(a.stats, sort, 'max') ?? -1) - (statValue(b.stats, sort, 'max') ?? -1)
}

export function filterRoster(roster: readonly SiteCharacter[], f: RosterFilter): SiteCharacter[] {
  const sign = f.dir === 'asc' ? 1 : -1
  return roster.filter(c => matches(c, f)).sort((a, b) => compare(a, b, f.sort) * sign)
}

type FileStatKey = (typeof FILE_STATS)[number]['key']

/** ค่าสูงสุดของแต่ละสเตตัสในทุกตัวละคร ใช้เป็นเต็มแถบ */
export function topStats(roster: readonly SiteCharacter[]): Record<FileStatKey, number> {
  const top = (key: FileStatKey) => Math.max(1, ...roster.map(c => statValue(c.stats, key, 'max') ?? 0))
  return { health: top('health'), attack: top('attack'), defense: top('defense'), magic_resistance: top('magic_resistance') }
}

export const MAX_COMPARE = 3

/** กดซ้ำ = เอาออก · เต็มแล้วคืน null ให้หน้าเว็บแจ้งเอง */
export function togglePick(picked: readonly string[], id: string): string[] | null {
  if (picked.includes(id)) return picked.filter(p => p !== id)
  return picked.length < MAX_COMPARE ? [...picked, id] : null
}
