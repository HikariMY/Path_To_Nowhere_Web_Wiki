import { fetchAllBuilds, toBuild, type TeamBuild } from '../../hooks/useTeamCatalog'
import { cachedLoad } from '../../lib/cachedLoad'
import { readEffects, usersByBrand, type BrandListItem } from '../../lib/crimebrandList'
import { loadRoster, type SiteCharacter } from '../../lib/siteRoster'
import { supabase } from '../../lib/supabase'

export interface Brand extends BrandListItem {
  id: string
  slug: string
  icon_url: string | null
  artwork_url: string | null
  unreleased: boolean
  note: string | null
  flavors: { piece: number; text: string }[]
}

export interface BrandCatalog {
  brands: Brand[]
  byId: ReadonlyMap<string, SiteCharacter>
  buildById: ReadonlyMap<string, TeamBuild>
}

const readFlavors = (value: unknown): Brand['flavors'] =>
  (Array.isArray(value) ? value as { piece?: number; text?: string }[] : [])
    .flatMap(f => (f?.text ? [{ piece: f.piece ?? 0, text: f.text }] : []))

export const loadBrands = cachedLoad(async (): Promise<BrandCatalog> => {
  const [rows, builds, roster] = await Promise.all([
    supabase.from('crimebrands').select('*').order('release_order', { ascending: false }),
    fetchAllBuilds(),
    loadRoster(),
  ])
  if (rows.error) throw rows.error
  const users = usersByBrand(builds)
  return {
    byId: new Map(roster.map(c => [c.id, c])),
    buildById: new Map(builds.map(b => [b.id, toBuild(b)])),
    brands: rows.data.map(r => ({
      id: r.id, slug: r.slug, name: r.name, rank: r.rank, source: r.source?.trim() || null, icon_url: r.icon_url, artwork_url: r.artwork_url,
      unreleased: r.unreleased, note: r.note, set_bonus: r.set_bonus, release_order: r.release_order,
      effects: readEffects(r.effects), flavors: readFlavors(r.flavor_texts), users: [...new Set([...(r.recommended_char_ids ?? []), ...(users.get(r.id) ?? [])])],
    })),
  }
})
