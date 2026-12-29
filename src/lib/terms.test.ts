import { describe, expect, it } from 'vitest'
import { buildTermIndex, entryKey, linkText, nodePlace, placeKey, skillPlace } from './terms'

const character = {
  name: 'Daffodil',
  skills: [
    { name: 'Bone', tags: ['โจมตีปกติ'], description: 'โจมตี' },
    { name: 'To Hide Treasures', tags: ['อัลติเมท', '28 Energy'], description: 'อัญเชิญ [Terracotta] 1 ตัว ได้ [Seal]\n\n[Terracotta]: สิ่งอัญเชิญ คงอยู่ 12 วินาที' },
    { name: 'Vivid Glaze', tags: ['สกิลติดตัว 1 (Passive 1)'], description: 'เพิ่มขึ้น 30%', levels: Array(10).fill('เพิ่มขึ้น 30%') as string[] },
    { name: 'Temper', tags: ['สกิลติดตัว 2 (Passive 2)'], description: 'ได้ [Burn] ทุกครั้ง' },
  ],
  shackles: [{ stage: 1, cost: 1, bonus: '', bonus_th: 'ได้ [Edge]\n[Edge]: เครื่องหมายพิเศษ' }],
  exclusive_crimebrand: null,
  overview_cards: null,
}
const index = buildTermIndex(character, ['Burn', 'Frostbite'])
const terms = (text: string, slots = true) => linkText(index, text, slots).filter(p => p.kind === 'term').map(p => p.text)

describe('หาที่มาของชื่อ', () => {
  it('เอฟเฟกต์ที่สกิลอธิบายไว้ คืนคำอธิบายกับชื่อสกิล', () => {
    const hit = index.find('terracotta')
    expect(hit?.entry).toMatchObject({ kind: 'effect', title: 'Terracotta', source: { name: 'To Hide Treasures', slot: 'อัลติเมท' } })
    expect(hit?.entry?.sections[0].body[0].text).toContain('12 วินาที')
  })
  it('เอฟเฟกต์ที่อธิบายใน Shackle', () => expect(index.find('Edge')?.entry?.source.slot).toBe('Shackle 1'))
  it.each([['สกิลติดตัว 1', 'Vivid Glaze'], ['สกิลติดตัวที่ 2', 'Temper'], ['Passive 1', 'Vivid Glaze'], ['อัลติเมท', 'To Hide Treasures'], ['โจมตีปกติ', 'Bone']])(
    '%s → %s', (term, name) => expect(index.find(term)?.entry?.source.name).toBe(name))
  it('ชื่อที่ไม่มีคำอธิบายแยก พาไปสกิลที่พูดถึง', () => expect(index.find('Seal')?.entry).toMatchObject({ kind: 'mention', source: { name: 'To Hide Treasures' } }))
  it('แท็กกลางมาก่อนการพูดถึงเฉย ๆ', () => expect(index.find('Frostbite')).toEqual({ tag: 'Frostbite' }))
  it.each(['น้ำแข็งกัด (Frostbite)', 'Frostbite Damage', 'เย็น / Frostbite'])('รูปอื่นของชื่อ %s', term => expect(index.find(term)).toEqual({ tag: 'Frostbite' }))
  it('โหนด Reforge ตามชื่อที่ไม่มีคำต่อท้าย', () => {
    const node = { id: 'n1', slot: 's2-top-a', name: 'Mist Veil - Reforge', cost: 3, stats: [], description_th: 'ลดคูลดาวน์' }
    const withReforge = buildTermIndex({ ...character, reforge: { nodes: [node], stages: [], presets: [] } }, [])
    expect(withReforge.find('Mist Veil')?.entry).toMatchObject({ kind: 'skill', source: { slot: 'Reforge ขั้น 2' } })
  })
  it('สถานะทั่วไปที่ตัวละครไม่ได้อธิบายเอง', () => expect(index.find('Burn')).toMatchObject({ entry: { kind: 'common' }, tag: 'Burn' }))
  it('ชื่อที่ต่อท้ายด้วยชื่อตัวละครเอง ใช้แทนชื่อสั้นได้', () => {
    const skills = [{ name: 'Dance', tags: ['โจมตีปกติ'], description: 'ติด [Burn]\n[Burn - Hestia]: ของ Hestia' }]
    expect(buildTermIndex({ ...character, name: 'Hestia', skills }, ['Burn']).find('Burn')?.entry).toMatchObject({ kind: 'effect', title: 'Burn - Hestia' })
  })
  it.each([['Stunned', 'Stun'], ['Terracottas', 'Terracotta']])('%s = %s', (term, title) => expect(index.find(term)?.entry?.title).toBe(title))
  it('ชื่อเอกพจน์หาชื่อพหูพจน์ที่อธิบายไว้', () => {
    const skills = [{ name: 'Steal', tags: ['โจมตีปกติ'], description: 'เก็บ [Artwork]\n[Artworks]: ของที่ขโมยได้' }]
    expect(buildTermIndex({ ...character, skills }, []).find('Artwork')?.entry?.title).toBe('Artworks')
  })
  it('ไม่รู้จัก = null', () => expect(index.find('Nothing')).toBeNull())
})

describe('รู้ว่าลิงก์พากลับมาที่เดิมหรือไม่', () => {
  const bone = index.find('โจมตีปกติ')?.entry
  it('สกิลเดียวกัน = ที่เดิม', () => expect(bone && entryKey(bone)).toBe(placeKey(skillPlace({ name: 'Bone', tags: ['โจมตีปกติ'], order: 1, description: '' } as never))))
  it('โหนด Reforge ชื่อเดียวกับสกิล = คนละที่', () => {
    expect(bone && entryKey(bone)).not.toBe(placeKey(nodePlace({ name: 'Bone - Reforge', slot: 's1-top-a' })))
  })
})

describe('ลิงก์ชื่อที่ไม่มีวงเล็บเหลี่ยม', () => {
  it('คำบอกช่องและชื่อสกิล ครั้งแรกของย่อหน้าเท่านั้น', () => {
    expect(terms('บัฟของสกิลติดตัว 1 และอัลติเมท อัลติเมทของ Vivid Glaze')).toEqual(['สกิลติดตัว 1', 'อัลติเมท', 'Vivid Glaze'])
  })
  it('ในคำอธิบายสกิลไม่ลิงก์คำบอกช่อง', () => expect(terms('อัลติเมททำให้ติด Burn', false)).toEqual(['Burn']))
  it('ไม่จับกลางคำ และไม่เปลี่ยนข้อความ', () => {
    expect(terms('Burning')).toEqual([])
    expect(linkText(index, 'ติด Burn แล้ว').map(p => p.text).join('')).toBe('ติด Burn แล้ว')
  })
})
