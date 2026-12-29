import { supabase } from '../../lib/supabase'
import { NAV_LINKS } from '../../lib/navLinks'
import { JOB_CLASS_LABEL, TENDENCY_ICON } from '../../lib/constants'
import { abilityTagsOf } from '../../lib/rosterFilter'
import { artOf, loadRoster, type SiteCharacter } from '../../lib/siteRoster'
import type { SearchItem } from '../../lib/quickSearch'

export const PAGE_ITEMS: SearchItem[] = NAV_LINKS.map(l => ({
  kind: 'page', label: l.label, sub: l.label === l.en ? undefined : l.en, href: l.to,
}))

/** ลิงก์ไปหน้ารวมตัวละครที่กรองคลาสนั้นไว้แล้ว — โชว์ตั้งแต่ยังไม่พิมพ์ */
export const CLASS_ITEMS: SearchItem[] = Object.entries(JOB_CLASS_LABEL).map(([key, label]) => ({
  kind: 'class', label, href: `/characters?class=${key}`, img: TENDENCY_ICON[key],
}))

type CrimebrandHit = { name: string; slug: string; icon_url: string | null; rank: string }
type ModeHit = { name: string; slug: string }

let cache: Promise<SearchItem[]> | null = null

/** โหลดครั้งแรกที่เปิดค้นหา แล้วจำไว้ทั้งเซสชัน — ถ้ามีส่วนไหนโหลดไม่ได้ ครั้งหน้าที่เปิดจะลองใหม่ */
export function loadSearchItems(): Promise<SearchItem[]> {
  if (!cache) {
    cache = fetchAll()
      .then(({ items, complete }) => {
        if (!complete) cache = null
        return items
      })
      .catch(() => {
        // เน็ตหลุดระหว่างโหลด — ยังค้นหาหน้าหลักได้ เปิดครั้งหน้าลองโหลดใหม่
        cache = null
        return []
      })
  }
  return cache
}

function tagItems(roster: readonly SiteCharacter[]): SearchItem[] {
  const count = new Map<string, number>()
  roster.flatMap(abilityTagsOf).forEach(t => count.set(t, (count.get(t) ?? 0) + 1))
  return [...count].map(([tag, n]) => ({
    kind: 'tag', label: tag, sub: `${n} คน`, href: `/characters?tag=${encodeURIComponent(tag)}`,
  }))
}

async function fetchAll(): Promise<{ items: SearchItem[]; complete: boolean }> {
  const [roster, brands, modes] = await Promise.all([
    loadRoster().catch(() => null),
    supabase.from('crimebrands').select('name, slug, icon_url, rank').order('release_order'),
    // ไกด์โหมดมาจาก migration แยก — โหลดไม่ได้ก็แค่ไม่มีกลุ่มนี้
    supabase.from('game_modes').select('name, slug').order('sort_order'),
  ])
  const items: SearchItem[] = [
    ...(roster ?? []).map(c => ({
      kind: 'character' as const, label: c.name, href: `/characters/${c.slug}`, img: artOf(c),
      sub: c.is_unreleased ? `${c.rarity}, ยังไม่มา Global` : c.rarity,
    })),
    ...((brands.data || []) as CrimebrandHit[]).map(b => ({
      kind: 'crimebrand' as const, label: b.name, href: `/crimebrands/${b.slug}`, img: b.icon_url, sub: b.rank,
    })),
    ...((modes.data || []) as ModeHit[]).map(m => ({
      kind: 'mode' as const, label: m.name, href: `/modes/${m.slug}`,
    })),
    ...tagItems(roster ?? []),
  ]
  return { items, complete: roster !== null && !brands.error && !modes.error }
}
