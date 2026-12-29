import { ABILITY_TAG_GROUPS, TAG_DESCRIPTIONS } from './abilityTags'
import { ALIGNMENT_ICON, ALIGNMENT_LABEL, JOB_CLASS_LABEL, TENDENCY_ICON } from './constants'

// ============================================================
// หน้าข้อมูลเกม: ข้อความตั้งต้น + สิ่งที่แอดมินแก้หรือเพิ่มใน game_info (logic ล้วน)
// ============================================================

const DEFAULT_ALIGNMENT_DESC: Record<string, string> = {
  violence:   'ผู้ที่เลือกใช้กำลังและความรุนแรงเป็นเครื่องมือ ไม่ว่าจะเพื่อเป้าหมายใดก็ตาม',
  love:       'ขับเคลื่อนด้วยความรักและความผูกพัน ยอมเสี่ยงทุกอย่างเพื่อผู้ที่ตนรัก',
  greed:      'แสวงหาทรัพยากรและอำนาจโดยไม่รู้จักพอ มองทุกสิ่งเป็นโอกาสที่จะได้มาซึ่งประโยชน์',
  treachery:  'เชี่ยวชาญการหักหลังและใช้กลอุบาย ไว้ใจได้ยาก แต่มักได้ผลลัพธ์ที่ต้องการ',
  limbo:      'ลอยอยู่ระหว่างขั้ว ไม่ยึดติดกับฝ่ายใดอย่างแน่ชัด ปรับตัวได้กับทุกสถานการณ์',
  anger:      'ถูกขับเคลื่อนด้วยความโกรธและความเคียดแค้น พลังงานเชิงลบกลายเป็นแรงผลักดันที่ไม่อาจหยุดยั้ง',
  sloth:      'ดูเฉื่อยชาภายนอก แต่ซ่อนศักยภาพไว้ภายใน เลือกเคลื่อนไหวเฉพาะเมื่อจำเป็น',
  fraud:      'เชี่ยวชาญการหลอกลวงและสร้างภาพลักษณ์ ความจริงและเท็จในมือของพวกเขาเป็นเพียงเครื่องมือ',
  heresy:     'ท้าทายความเชื่อและกฎเกณฑ์ที่มีอยู่ มองโลกด้วยมุมมองที่แตกต่างจากคนส่วนใหญ่อย่างสิ้นเชิง',
  immortal:   'ผู้ที่อยู่เหนือกาลเวลา ประสบการณ์อันยาวนานทำให้มีมุมมองที่แตกต่างจากมนุษย์ธรรมดา',
  pestilence: 'เชื่อมโยงกับพลังของโรคระบาดและการแพร่กระจาย ตัวแทนของความเปลี่ยนแปลงที่หลีกเลี่ยงไม่ได้',
  infinite:   'แสวงหาความเป็นอนันต์ ไม่มีขีดจำกัดในความทะเยอทะยานและศักยภาพ',
  famine:     'ตัวแทนของความขาดแคลนและความหิวโหย พลังงานของพวกเขามาจากความต้องการที่ไม่เคยได้รับการเติมเต็ม',
  war:        'เกิดมาเพื่อสงคราม ความขัดแย้งคือที่ที่พวกเขาเปล่งประกายและรู้สึกมีชีวิตชีวาที่สุด',
  death:      'เผชิญหน้ากับความตายอย่างไม่หวั่นเกรง บางครั้งทำหน้าที่เป็นผู้นำพาหรือตัวแทนของจุดสิ้นสุด',
  sequester:  'เลือกที่จะแยกตัวออกจากสังคม พลังของพวกเขาเติบโตในความเงียบสงัดและการสันโดษ',
}

const DEFAULT_CLASS_DESC: Record<string, string> = {
  arcane: 'นักเวทย์มนตร์ที่ใช้ Magic DMG โจมตีศัตรู มักมีสกิลพิเศษที่ควบคุมพลังงานเวทมนตร์',
  breaker: 'นักรบ Umbra ที่เชี่ยวชาญการสร้าง Core Damage และทำลายการป้องกันของศัตรู',
  fury: 'นักรบดุดันที่เน้น Physical DMG สูง ดีลสูงในระยะสั้น เหมาะกับการรุกอย่างต่อเนื่อง',
  guard: 'ผู้พิทักษ์ Endura ที่เน้นการป้องกัน รับดาเมจแทนเพื่อนร่วมทีม และใช้ Shield Support',
  inclusion: 'ผู้สนับสนุน Catalyst ที่ช่วยทีมด้วยการบัฟ ฮีล และ Energy Recovery ต่างๆ',
  reticle: 'นักยิงระยะไกล Reticle โจมตีจากระยะปลอดภัย มักมีสกิลที่ใช้ Weakspot หรือ True DMG',
}

/** ชื่อหมวดแท็กในฐานข้อมูลเป็นอังกฤษ หน้าเว็บใช้ชื่อไทย */
const TAG_GROUP_TH: Record<string, string> = {
  'DMG Type': 'ชนิดดาเมจ',
  'Combat Type': 'รูปแบบการโจมตี',
  'System Type': 'ระบบเฉพาะ',
  'Support Type': 'สนับสนุนทีม',
  'Control Type': 'ควบคุมศัตรู',
  'Special Effect': 'เอฟเฟกต์พิเศษ',
}

export interface InfoRow {
  category: string
  key: string
  data: { desc?: string; label?: string; icon_url?: string; is_custom?: boolean; group_label?: string } | null
}
export interface InfoEntry { key: string; label: string; icon: string | null; desc: string }
export interface TagEntry { tag: string; desc: string }
export interface TagSection { label: string; tags: TagEntry[] }

function entries(rows: readonly InfoRow[], labels: Record<string, string>, icons: Record<string, string>, fallback: Record<string, string>): InfoEntry[] {
  const saved = new Map(rows.map(r => [r.key, r.data]))
  const known = Object.entries(labels).map(([key, label]) =>
    ({ key, label, icon: icons[key] ?? null, desc: saved.get(key)?.desc ?? fallback[key] ?? '' }))
  const custom = rows.filter(r => r.data?.is_custom && !(r.key in labels))
    .map(r => ({ key: r.key, label: r.data?.label || r.key, icon: r.data?.icon_url ?? null, desc: r.data?.desc ?? '' }))
  return [...known, ...custom]
}

const of = (rows: readonly InfoRow[], category: string) => rows.filter(r => r.category === category)

export const classEntries = (rows: readonly InfoRow[]): InfoEntry[] =>
  entries(of(rows, 'tendency'), JOB_CLASS_LABEL, TENDENCY_ICON, DEFAULT_CLASS_DESC)

export const alignmentEntries = (rows: readonly InfoRow[]): InfoEntry[] =>
  entries(of(rows, 'alignment'), ALIGNMENT_LABEL, ALIGNMENT_ICON, DEFAULT_ALIGNMENT_DESC)

/** แท็กทุกหมวด รวมที่แอดมินเพิ่มเอง · หมวดที่ไม่รู้จักไปรวมที่ "อื่นๆ" */
export function tagSections(rows: readonly InfoRow[]): TagSection[] {
  const tagRows = of(rows, 'tag')
  const saved = new Map(tagRows.map(r => [r.key, r.data?.desc]))
  const entry = (tag: string): TagEntry => ({ tag, desc: saved.get(tag) ?? TAG_DESCRIPTIONS[tag] ?? '' })
  const known = new Set(ABILITY_TAG_GROUPS.flatMap(g => g.tags))
  const custom = tagRows.filter(r => r.data?.is_custom && !known.has(r.key))
  const groups = new Set(ABILITY_TAG_GROUPS.map(g => g.label))
  const sections = ABILITY_TAG_GROUPS.map(g => ({
    label: TAG_GROUP_TH[g.label] ?? g.label,
    tags: [...g.tags, ...custom.filter(r => r.data?.group_label === g.label).map(r => r.key)].map(entry),
  }))
  const rest = custom.filter(r => !groups.has(r.data?.group_label ?? '')).map(r => entry(r.key))
  return rest.length > 0 ? [...sections, { label: 'อื่นๆ', tags: rest }] : sections
}

export function searchTags(sections: readonly TagSection[], query: string): TagSection[] {
  const q = query.trim().toLowerCase()
  return sections
    .map(s => ({ ...s, tags: s.tags.filter(t => !q || `${t.tag} ${t.desc}`.toLowerCase().includes(q)) }))
    .filter(s => s.tags.length > 0)
}
