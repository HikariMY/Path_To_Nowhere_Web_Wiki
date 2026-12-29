import { cachedLoad } from './cachedLoad'
import type { RosterCharacter } from './characterFile'
import { supabase } from './supabase'
import type { Character } from '../types/models'

/** ตัวละครแบบย่อที่หน้ารวมทุกหน้าใช้ร่วมกัน */
export type SiteCharacter = RosterCharacter
  & Pick<Character, 'faction' | 'tags' | 'is_limited' | 'is_new' | 'release_date' | 'splash_url'>
  & { has_reforge: boolean }

const COLUMNS = 'id,slug,name,rarity,job_class,faction,stats,tags,ability_tags,is_unreleased,is_limited,is_new,release_date,portrait_url,portrait_pos,portrait_zoom,splash_url,release_order'

/** ทุกตัว ใหม่ไปเก่า — ไม่โหลดต้นไม้ Reforge มาทั้งก้อน เอาแค่ว่าใครมี */
export const loadRoster = cachedLoad(async (): Promise<SiteCharacter[]> => {
  const [all, reforged] = await Promise.all([
    supabase.from('characters').select(COLUMNS).order('release_order', { ascending: false }),
    supabase.from('characters').select('id').not('reforge', 'is', null),
  ])
  if (all.error) throw all.error
  if (reforged.error) throw reforged.error
  const withReforge = new Set(reforged.data.map(c => c.id))
  return (all.data as unknown as Omit<SiteCharacter, 'has_reforge'>[]).map(c => ({ ...c, has_reforge: withReforge.has(c.id) }))
})

export const artOf = (c: Pick<Character, 'portrait_url' | 'splash_url'>): string | null => c.portrait_url || c.splash_url
