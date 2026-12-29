import type { CharacterSkin, SkinObtain } from '../types/models'

// ============================================================
// ชุด (สกิน) ของตัวละคร — logic ล้วน ไม่แตะ React / Supabase
// ============================================================

export const OBTAIN_LABEL: Record<SkinObtain, string> = {
  shop: 'ซื้อในร้าน',
  pass: 'พาสตรวจการณ์',
  event: 'ของรางวัลกิจกรรม',
  other: 'แจกหรือช่องทางพิเศษ',
  retired: 'เลิกขายแล้ว',
}

export const OBTAIN_KEYS = Object.keys(OBTAIN_LABEL) as SkinObtain[]

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

export const isSkinDate = (v: string): boolean =>
  DATE_PATTERN.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v

/** ภาพต้องอยู่ในเว็บเอง (/...) หรือเป็น https — กันลิงก์แปลกปลอมจากข้อมูลที่กรอกผิด */
export const isSkinImage = (v: string): boolean => /^(\/(?!\/)|https:\/\/)/.test(v)

const isObtain = (v: unknown): v is SkinObtain => OBTAIN_KEYS.includes(v as SkinObtain)

/** อ่าน jsonb จาก DB — ชุดที่ไม่มี id, ชื่อ หรือภาพถูกข้าม เรียงใหม่ไปเก่า */
export function parseSkins(raw: unknown): CharacterSkin[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const skins = raw.flatMap((item): CharacterSkin[] => {
    if (typeof item !== 'object' || item === null) return []
    const r = item as Record<string, unknown>
    const id = text(r.id)
    const name_cn = text(r.name_cn)
    const name_th = text(r.name_th)
    const image_url = text(r.image_url)
    const date = text(r.released_cn)
    if (!id || seen.has(id) || !(name_cn || name_th) || !isSkinImage(image_url)) return []
    seen.add(id)
    return [{
      id, name_cn, name_th, image_url,
      released_cn: isSkinDate(date) ? date : null,
      obtain: isObtain(r.obtain) ? r.obtain : 'other',
    }]
  })
  return sortSkins(skins)
}

/** ใหม่ไปเก่า · ไม่รู้วันอยู่ท้าย · คืน array ใหม่ */
export function sortSkins(skins: readonly CharacterSkin[]): CharacterSkin[] {
  return [...skins].sort((a, b) => (b.released_cn ?? '').localeCompare(a.released_cn ?? ''))
}

export const skinName = (s: Pick<CharacterSkin, 'name_cn' | 'name_th'>): string => s.name_th || s.name_cn

/** ข้อผิดพลาดก่อนแอดมินบันทึก (ภาษาไทย) — null = บันทึกได้ */
export function skinFormError(s: Omit<CharacterSkin, 'id'>): string | null {
  if (!s.name_th && !s.name_cn) return 'กรุณากรอกชื่อชุดอย่างน้อยหนึ่งภาษา'
  if (!s.image_url) return 'กรุณาใส่ภาพของชุด'
  if (!isSkinImage(s.image_url)) return 'ลิงก์ภาพต้องขึ้นต้นด้วย https:// หรือ /'
  if (s.released_cn && !isSkinDate(s.released_cn)) return 'วันที่ไม่ถูกต้อง'
  return null
}
