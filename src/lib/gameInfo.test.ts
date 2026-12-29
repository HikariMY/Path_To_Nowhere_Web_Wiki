import { describe, expect, it } from 'vitest'
import { alignmentEntries, classEntries, searchTags, tagSections, type InfoRow } from './gameInfo'

const row = (category: string, key: string, data: InfoRow['data']): InfoRow => ({ category, key, data })

describe('ข้อมูลเกม', () => {
  it('ข้อความที่แอดมินแก้มาก่อนค่าตั้งต้น', () => {
    const [arcane, umbra] = classEntries([row('tendency', 'arcane', { desc: 'แก้แล้ว' })])
    expect(arcane).toMatchObject({ key: 'arcane', label: 'Arcane', desc: 'แก้แล้ว' })
    expect(umbra.desc).not.toBe('')
  })
  it('หมวดที่แอดมินเพิ่มเองต่อท้าย', () => {
    const last = alignmentEntries([row('alignment', 'hope', { label: 'Hope', desc: 'x', is_custom: true })]).at(-1)
    expect(last).toEqual({ key: 'hope', label: 'Hope', icon: null, desc: 'x' })
  })
  it('แท็กใหม่เข้าหมวดที่ระบุ หมวดไม่รู้จักไปอื่นๆ', () => {
    const sections = tagSections([
      row('tag', 'Windgnaw', { desc: 'ลม', is_custom: true, group_label: 'System Type' }),
      row('tag', 'Mystery', { is_custom: true, group_label: 'Unknown' }),
    ])
    expect(sections.find(s => s.label === 'ระบบเฉพาะ')?.tags.at(-1)).toEqual({ tag: 'Windgnaw', desc: 'ลม' })
    expect(sections.at(-1)).toEqual({ label: 'อื่นๆ', tags: [{ tag: 'Mystery', desc: '' }] })
  })
  it('ค้นได้ทั้งชื่อและความหมาย ตัดหมวดที่ว่าง', () => {
    const sections = [{ label: 'a', tags: [{ tag: 'Burn', desc: 'ไฟ' }] }, { label: 'b', tags: [{ tag: 'Stun', desc: 'มึน' }] }]
    expect(searchTags(sections, 'ไฟ').map(s => s.label)).toEqual(['a'])
    expect(searchTags(sections, 'STUN').map(s => s.label)).toEqual(['b'])
    expect(searchTags(sections, '')).toHaveLength(2)
  })
})
