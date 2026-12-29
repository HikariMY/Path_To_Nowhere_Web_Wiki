import type { Database } from './database.types'

export type Profile = Database['public']['Tables']['profiles']['Row']
export type Character = Database['public']['Tables']['characters']['Row']
export type GameEvent = Database['public']['Tables']['events']['Row']
export type ForumCategory = Database['public']['Tables']['forum_categories']['Row']
export type ForumPost = Database['public']['Tables']['forum_posts']['Row']
export type ForumReply = Database['public']['Tables']['forum_replies']['Row']
export type TierList = Database['public']['Tables']['tier_lists']['Row']
export type TierListVote = Database['public']['Tables']['tier_list_votes']['Row']
export type AdminLog = Database['public']['Tables']['admin_logs']['Row']

// Extended types with joins
export type ForumPostWithAuthor = ForumPost & {
  author: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url' | 'role'>
  category?: Pick<ForumCategory, 'id' | 'name' | 'slug' | 'color'>
}

export type ForumReplyWithAuthor = ForumReply & {
  author: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url' | 'role'>
}

export type TierListWithAuthor = TierList & {
  author: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url' | 'role'>
  user_voted?: boolean
}

// Skill range grid schema
export interface SkillRange {
  rows: number
  cols: number
  cells: number[]  // 0=empty, 1=active, 2=self position (red)
}

// Skill schema (new)
export interface CharacterSkill {
  id?: string
  name: string
  order?: number        // 1st / 2nd / 3rd / 4th unlock slot
  tags?: string[]       // e.g. ['Normal ATK'] or ['Ultimate', '18 Energy', '1 Core Damage']
  description?: string
  icon_url?: string
  levels?: string[]     // 10 entries indexed 0-9 (LV1-LV10), empty string = no change
  range?: SkillRange
  range2?: SkillRange   // optional 2nd range (e.g. a transformed/alternate state)
  range3?: SkillRange   // optional 3rd range (e.g. a third firing direction)
}

// Stats schema
export interface CharacterStats {
  hp: number
  atk: number
  def: number
  res: number
  spd: number
  crit_rate?: number
  crit_dmg?: number
}

// Shackle break schema
export interface ShackleBreak {
  stage: number
  cost: number
  bonus: string
  bonus_th: string
  name?: string
  icon_url?: string
}

// ---- ชุด (สกิน) ของตัวละคร (characters.skins jsonb) ----

// ช่องทางที่ได้ชุดมา — ความหมายและป้ายภาษาไทยอยู่ใน lib/skins.ts
export type SkinObtain = 'shop' | 'pass' | 'event' | 'other' | 'retired'

export interface CharacterSkin {
  id: string
  name_cn: string
  name_th: string
  released_cn: string | null   // YYYY-MM-DD วันที่ออกในเซิร์ฟจีน
  obtain: SkinObtain
  image_url: string            // /skins/... ในเว็บ หรือ URL ใน bucket characters
}

// ---- Reforge schema (characters.reforge jsonb) ----

// ค่าที่นับรวมได้ เช่น Attack +4.5% หรือ HP +250 (label เดียวกัน + unit เดียวกัน = บวกรวมกัน)
export interface ReforgeStat {
  label: string
  value: number
  unit: 'percent' | 'flat'
}

export type ReforgeNodeCategory = 'attribute' | 'special'

/**
 * ช่องโหนดตายตัว เหมือนกันทุกตัวละคร — ความหมายของแต่ละช่องดู REFORGE_SLOTS ใน lib/reforge.ts
 * s<stage>-<top|bot>-<a ซ้าย|b ขวา>; ช่อง EX (Stage 3 ล่างขวา) ไม่ใช่โหนด จึงไม่อยู่ในนี้
 */
export type ReforgeSlotId =
  | 's1-top-a' | 's1-top-b' | 's1-bot-a' | 's1-bot-b'
  | 's2-top-a' | 's2-top-b' | 's2-bot-a' | 's2-bot-b'
  | 's3-top-a' | 's3-bot-a'
  | 's4-bot-a' | 's4-bot-b'

export interface ReforgeNode {
  id: string
  slot: ReforgeSlotId      // โหนด 2 ตัวในช่องเดียวกัน = คู่ Choice เลือกได้ 1
  name: string
  name_th?: string
  cost: number
  icon_url?: string
  description?: string
  description_th?: string
  stats?: ReforgeStat[]
}

// วัสดุที่ใช้ปลด Stage (1–2 ชิ้นต่อ Stage)
export interface ReforgeMaterial {
  name: string
  icon_url?: string
  qty: number
}

// ข้อมูลราย Stage ของตัวละคร — วง Intensify มีทุก Stage, วง COST (Leap) เป็นค่าคงที่ของระบบ
export interface ReforgeStageInfo {
  stage: number
  intensify: ReforgeStat[]
  materials: ReforgeMaterial[]
}

// Overlimit Anchor (EX) ของตัวละครนี้ — ตัวละครอื่นยืมไปใส่ได้ทุกตัว (exclusive_classes เป็นข้อมูลอ้างอิงเท่านั้น)
export interface ReforgeExAnchor {
  name: string
  name_th?: string
  description: string
  description_th?: string
  icon_url?: string
  exclusive_classes: string[]   // ว่าง = ทุกคลาส
}

export interface ReforgePreset {
  id: string
  name: string
  node_ids: string[]
}

export interface ReforgeData {
  nodes: ReforgeNode[]
  stages: ReforgeStageInfo[]   // ครบ 4 Stage เสมอหลัง parseReforge
  ex_anchor?: ReforgeExAnchor
  presets: ReforgePreset[]
}

// build Reforge ที่แนบในไกด์ (character_guides.reforge_build jsonb)
export interface ReforgeGuideBuild {
  nodes: string[]        // id โหนดที่เปิด
  ex: string | null      // character_id เจ้าของ EX ที่เลือก
}

// Tier list tiers schema
// เครื่องหมายมุมรูปแบบเทียร์ลิสต์จีน (ความหมายอยู่ใน lib/tierMarks.ts)
export type TierMarkKey = 'new' | 'limited' | 'collab' | 'reforged' | 'archetype' | 'budget' | 'dated'

// รายละเอียดรายตัวในแถว — ช่องเสริม ข้อมูลเก่าไม่มีก็ได้
export interface TierCharDetail {
  marks?: TierMarkKey[]
  note?: string
  col?: number // คอลัมน์บทบาท (เริ่มที่ 0)
}

export interface TierRow {
  label: string
  color: string
  character_ids: string[]
  note?: string
  details?: Record<string, TierCharDetail>
}

export type TierServer = 'global' | 'cn'

// เครดิตต้นฉบับ (เทียร์ลิสต์ที่สรุปจากเซิร์ฟจีน)
export interface TierListSource {
  title: string
  author: string
  url: string
  original_url?: string
  date?: string
}

// คอลัมน์เสริมของ tier_lists (supabase_migration_tier_list_details.sql) — อ่านผ่าน readTierListMeta
export interface TierListMeta {
  server: TierServer
  roleColumns: string[]
  legend: TierMarkKey[]
  source: TierListSource | null
  isArchived: boolean
}

// Editor state
export interface TierEditorState {
  title: string
  description: string
  patch_version: string
  tiers: TierRow[]
  unassigned: string[]
}
