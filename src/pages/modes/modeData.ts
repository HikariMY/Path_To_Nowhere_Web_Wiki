import { cachedLoad, type CachedLoad } from '../../lib/cachedLoad'
import { eventLeft, fullDate } from '../../lib/eventBoard'
import { seasonState } from '../../lib/gameModes'
import { supabase } from '../../lib/supabase'
import type { GameModeRow, GameModeSourceRow } from '../../types'

export interface ModeCatalog { modes: GameModeRow[]; sources: GameModeSourceRow[] }

export const loadModes: CachedLoad<ModeCatalog> = cachedLoad(async (): Promise<ModeCatalog> => {
  const [modes, sources] = await Promise.all([
    supabase.from('game_modes').select('*').order('sort_order').order('name'),
    supabase.from('game_mode_sources').select('*').order('sort_order'),
  ])
  if (modes.error) throw modes.error
  // แหล่งอ้างอิงโหลดไม่ได้ ยังอ่านไกด์ได้
  if (sources.error) {
    console.error('โหลดแหล่งอ้างอิงไม่สำเร็จ', sources.error)
    loadModes.clear()
  }
  return { modes: modes.data as GameModeRow[], sources: (sources.data ?? []) as GameModeSourceRow[] }
})

export const SEA_MAP = '/modes/dissea.webp'

/** ตำแหน่งปุ่มบนแผนที่ DisSea (% ของภาพ) ตรงกับจุดในเกม */
export const SEA_PINS: Readonly<Record<string, readonly [left: number, top: number]>> = {
  'dark-domain': [10, 73],
  'eternal-nightmare': [45, 37],
  'intertidal-exploration': [58, 55],
  'oblivion-pit': [86, 68],
  'salva-chaos-shadow': [85, 37],
}

const SCREENS: readonly string[] = ['dreamscape', 'eternal-nightmare', 'oblivion-pit', 'dark-domain']
/** ภาพหน้าจอในเกมของโหมดที่ถ่ายไว้แล้ว */
export const screenOf = (slug: string): string | null => (SCREENS.includes(slug) ? `/modes/${slug}.webp` : null)

/** ข้อความในฐานข้อมูลใช้ขีดยาวคั่น หน้าเว็บใช้จุลภาคแทน */
export const plain = (text: string | null): string => (text ?? '').replace(/\s*[—–]\s*/g, ', ').replace(/\s+·\s+/g, ', ')

export function modeState(m: Pick<GameModeRow, 'in_global' | 'verified' | 'locked' | 'season_ends'>): string {
  if (!m.in_global) return 'ยังไม่พบใน Global'
  if (m.locked) return 'ยังล็อกในเกม'
  if (!m.verified) return 'รอยืนยันชื่อ'
  const season = seasonState(m.season_ends).state
  if (season === 'none' || !m.season_ends) return ''
  return season === 'ended'
    ? `รอบล่าสุดจบ ${fullDate(Date.parse(m.season_ends))}`
    : eventLeft({ start_date: null, end_date: m.season_ends }, Date.now())
}
