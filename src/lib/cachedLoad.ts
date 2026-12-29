const MINUTE = 60_000

export interface CachedLoad<T> {
  (): Promise<T>
  /** ลืมผลเดิม เรียกหลังแก้หรือลบข้อมูลจากหน้าเว็บ */
  clear: () => void
}

/**
 * จำผลโหลดไว้ใช้ร่วมกันหลายหน้า — เกินอายุแล้วโหลดใหม่ (แอดมินแก้ข้อมูลแล้วเห็นผลภายในอายุนั้น)
 * โหลดพลาดไม่จำ ครั้งต่อไปลองใหม่
 */
export function cachedLoad<T>(load: () => Promise<T>, maxAge = MINUTE, now: () => number = Date.now): CachedLoad<T> {
  let held: { at: number; value: Promise<T> } | null = null
  const read = () => {
    if (held && now() - held.at < maxAge) return held.value
    const value = load()
    const entry = { at: now(), value }
    held = entry
    value.catch(() => { if (held === entry) held = null })
    return value
  }
  return Object.assign(read, { clear: () => { held = null } })
}
