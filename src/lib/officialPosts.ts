// ============================================================
// โพสต์จากบัญชี X ทางการ — เก็บแค่เลขโพสต์กับสรุปไทย
// วันที่โพสต์ถอดจากเลขโพสต์ได้เอง (Snowflake) จึงไม่ต้องกรอก
// ============================================================

export const OFFICIAL_ACCOUNT = 'PathtoNowhereEN'
export const OFFICIAL_URL = `https://x.com/${OFFICIAL_ACCOUNT}`
// ตรงกับ check ใน supabase_migration_official_posts.sql
export const POST_SUMMARY_MAX = 200

const POST_URL = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d{15,20})(?:[/?#].*)?$/
const X_EPOCH = 1_288_834_974_657n

export type PostLinkCheck = { ok: true; id: string } | { ok: false; error: string }

export function parsePostLink(raw: string): PostLinkCheck {
  const match = POST_URL.exec(raw.trim())
  if (!match) return { ok: false, error: 'ลิงก์ต้องเป็นแบบ https://x.com/PathtoNowhereEN/status/ตัวเลข' }
  if (match[1].toLowerCase() !== OFFICIAL_ACCOUNT.toLowerCase()) {
    return { ok: false, error: `รับเฉพาะโพสต์ของ @${OFFICIAL_ACCOUNT}` }
  }
  return { ok: true, id: match[2] }
}

export const postUrl = (id: string): string => `${OFFICIAL_URL}/status/${id}`

/** เวลาที่โพสต์ (ms) — เลขผิดรูปแบบคืน null */
export function postTime(id: string): number | null {
  return /^\d{15,20}$/.test(id) ? Number((BigInt(id) >> 22n) + X_EPOCH) : null
}

/** ใหม่ไปเก่า — เทียบเป็นตัวเลขเพราะเลขอาจยาวไม่เท่ากัน */
export function newestFirst<T extends { id: string }>(posts: readonly T[]): T[] {
  return [...posts].sort((a, b) => (postTime(b.id) ?? 0) - (postTime(a.id) ?? 0))
}
