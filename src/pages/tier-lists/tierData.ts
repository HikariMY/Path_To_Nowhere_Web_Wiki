import { cachedLoad } from '../../lib/cachedLoad'
import { readTierListMeta } from '../../lib/tierList'
import { supabase } from '../../lib/supabase'
import type { TierListMeta, TierListWithAuthor, TierRow } from '../../types'

export interface TierListView {
  id: string
  title: string
  description: string | null
  patch: string | null
  official: boolean
  updatedAt: string
  author: string
  tiers: TierRow[]
  meta: TierListMeta
}

const COLUMNS = '*, author:profiles(id, username, avatar_url, role)'

function toView(row: TierListWithAuthor): TierListView {
  const tiers = Array.isArray(row.tiers) ? row.tiers as unknown as TierRow[] : []
  return {
    id: row.id, title: row.title, description: row.description, patch: row.patch_version, official: row.is_official,
    updatedAt: row.updated_at, author: row.author?.username ?? '',
    // แถวที่ไม่มี character_ids คือข้อมูลเสีย ข้ามไป
    tiers: tiers.filter(t => Array.isArray(t?.character_ids)),
    meta: readTierListMeta(row as unknown as Record<string, unknown>),
  }
}

// อันปัจจุบันก่อน (Global แล้วค่อย CN) ตามด้วยแพทช์ก่อนหน้า
const order = (t: TierListView) => (t.meta.isArchived ? 2 : 0) + (t.meta.server === 'cn' ? 1 : 0)

export const loadTierLists = cachedLoad(async (): Promise<TierListView[]> => {
  const { data, error } = await supabase.from('tier_lists').select(COLUMNS)
    .eq('is_public', true).eq('is_official', true).order('updated_at', { ascending: false })
  if (error) throw error
  return (data as unknown as TierListWithAuthor[]).map(toView).sort((a, b) => order(a) - order(b))
})

/** อันที่ไม่ได้อยู่ในรายการทางการ (แอดมินเปิดจากหลังบ้าน) */
export async function loadTierList(id: string): Promise<TierListView | null> {
  const { data, error } = await supabase.from('tier_lists').select(COLUMNS).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? toView(data as unknown as TierListWithAuthor) : null
}

export const tabLabel = (t: TierListView): string =>
  [t.meta.server === 'cn' ? 'เซิร์ฟจีน' : 'Global', t.meta.isArchived ? t.patch ?? 'แพทช์ก่อน' : ''].filter(Boolean).join(' ')
