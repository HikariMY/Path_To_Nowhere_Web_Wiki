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
  it('ชื่อ Shackle กดดูได้', () => {
    const shackles = [{ stage: 3, cost: 1, name: 'Soul Kiss', bonus: '', bonus_th: 'เพิ่มพลังโจมตี' }]
    expect(buildTermIndex({ ...character, shackles }, []).find('Soul Kiss')?.entry).toMatchObject({ kind: 'skill', source: { slot: 'Shackle 3' } })
  })
  it('นิยามกลางย่อหน้า จบที่บรรทัดเดียวกัน', () => {
    const skills = [{ name: 'Edict', tags: ['โจมตีปกติ'], description: 'ช่วยตามสถานะ\nสถานะ [Fettered]: มอบโล่ *(40%)\nสถานะ [Unfettered]: มอบรูน' }]
    const fettered = buildTermIndex({ ...character, skills }, []).find('Fettered')?.entry
    expect(fettered?.kind).toBe('effect')
    expect(fettered?.sections[0].body.map(p => p.text).join('')).toBe('มอบโล่ (40%)')
  })
  it('ข้อความเสริมกลางย่อหน้าไม่แทนความหมายของสถานะ', () => {
    const skills = [{ name: 'Shot', tags: ['โจมตีปกติ'], description: 'ยิง\nสถานะ [Corruption]: แรงขึ้น' }]
    const overview_cards = [{ title: 'Initial Attribute', content: '[Corruption - Shin]: เพิ่มพลังโจมตี 8%' }]
    expect(buildTermIndex({ ...character, name: 'Shin', skills, overview_cards }, []).find('Corruption')?.entry?.title).toBe('Corruption - Shin')
  })
  it('ความหมายทั่วไปกับของตัวเองแยกกัน แม้เขียนเป็นหัวข้อบรรทัดเดี่ยว', () => {
    const skills = [{ name: 'Strike', tags: ['โจมตีปกติ'], description: 'ติด [Life Loss]\n\n[Life Loss - Jasmine]\nวินาทีละ 175%' }]
    const overview_cards = [{ title: 'Mania Intensify', content: 'Sting\nแรงขึ้น\n\n[Life Loss]\nเสียหายต่อเนื่อง' }]
    const jasmine = buildTermIndex({ ...character, name: 'Jasmine', skills, overview_cards }, [])
    expect(jasmine.find('Life Loss')?.entry?.title).toBe('Life Loss')
    expect(jasmine.find('Life Loss - Jasmine')?.entry).toMatchObject({ kind: 'effect', title: 'Life Loss - Jasmine' })
  })
  it('ส่วนของชื่อใช้ได้เมื่อมีชื่อเดียว', () => {
    const one = [{ name: 'Shut', tags: ['โจมตีปกติ'], description: 'เข้าสู่ [Invigorate]\n\n[Invigorate - Matrix]: ขยายระยะ' }]
    const two = [{ ...one[0], description: one[0].description + '\n\n[Invigorate - Drone]: เร็วขึ้น' }]
    expect(buildTermIndex({ ...character, skills: one }, []).find('Invigorate')?.entry?.title).toBe('Invigorate - Matrix')
    expect(buildTermIndex({ ...character, skills: two }, []).find('Invigorate')?.entry?.kind).toBe('mention')
  })
  it('Mania และคำอธิบายในการ์ดภาพรวม', () => {
    const overview_cards = [{ title: 'Mania Intensify', content: 'Blaze\nเพิ่ม 10%\n\n[Seal]\nคือตราผนึก' }]
    const shackles = [{ stage: 1, cost: 1, bonus: '', bonus_th: 'Mania Intensify [Blazing Burn] แรงขึ้น' }]
    const mania = buildTermIndex({ ...character, shackles, overview_cards }, [])
    expect(mania.find('Blaze')?.entry).toMatchObject({ kind: 'skill', source: { slot: 'Mania Intensify' } })
    expect(linkText(mania, 'อัลติเมทและ Mania Intensify แรงขึ้น').map(p => p.kind)).toContain('term')
    expect(mania.find('Mania Intensify')?.entry?.title).toBe('Blaze')
    expect(mania.find('Blazing Burn')?.entry?.title).toBe('Blaze')
    expect(mania.find('Seal')?.entry).toMatchObject({ kind: 'effect', sections: [{ body: [{ text: 'คือตราผนึก' }] }] })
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
