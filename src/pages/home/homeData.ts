import { cachedLoad, type CachedLoad } from '../../lib/cachedLoad'
import { newestFirst } from '../../lib/officialPosts'
import { loadRoster, type SiteCharacter } from '../../lib/siteRoster'
import { supabase } from '../../lib/supabase'
import type { EventRow, OfficialPostRow } from '../../types/database.types'

const POSTS_SHOWN = 5

export interface HomeData {
  roster: SiteCharacter[]
  events: EventRow[]
  eventsFailed: boolean
  posts: OfficialPostRow[]
  brandCount: number
  brandArt: string | null
  modeCount: number
}

/** รายชื่อตัวละครโหลดไม่ได้ = ทั้งหน้าไม่ได้ · ส่วนอื่นพลาดได้โดยหน้าที่เหลือยังอยู่ */
export const loadHome: CachedLoad<HomeData> = cachedLoad(async (): Promise<HomeData> => {
  const [roster, events, posts, brands, modes] = await Promise.all([
    loadRoster(),
    supabase.from('events').select('*').eq('is_active', true),
    supabase.from('official_posts').select('*').eq('is_active', true),
    supabase.from('crimebrands').select('artwork_url').order('release_order', { ascending: false }),
    supabase.from('game_modes').select('id', { count: 'exact', head: true }),
  ])
  for (const result of [events, posts, brands, modes]) {
    if (!result.error) continue
    console.error('โหลดข้อมูลบางส่วนของหน้าแรกไม่สำเร็จ', result.error)
    // ผลไม่ครบไม่จำไว้ เปิดหน้าอีกครั้งจะลองโหลดใหม่
    loadHome.clear()
  }
  return {
    roster,
    events: events.data ?? [],
    eventsFailed: events.error !== null,
    posts: newestFirst(posts.data ?? []).slice(0, POSTS_SHOWN),
    brandCount: brands.data?.length ?? 0,
    brandArt: brands.data?.find(b => b.artwork_url)?.artwork_url ?? null,
    modeCount: modes.count ?? 0,
  }
})
