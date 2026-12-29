import { describe, expect, it } from 'vitest'
import { effectKind, filterBrands, hasEffect, NO_FILTER, readEffects, sourceGroup, usersByBrand, type BrandListItem } from './crimebrandList'

describe('จัดกลุ่มจากข้อความ', () => {
  it.each([
    ['Attack', 'ATK'], [' Attack', 'ATK'], ['พลังชีวิต', 'HP'], ['Health', 'HP'], [' Defense', 'ป้องกัน'],
    ['ลดความเสียหายที่ได้รับ', 'ป้องกัน'], ['Damage Taken Reduction', 'ป้องกัน'], ['Damage การโจมตีปกติ', 'ดาเมจ'],
    ['ฟื้นฟูพลังงาน', 'ฟื้นฟู'], ['Energy Recovery', 'ฟื้นฟู'], ['อัตราคริติคอล', 'คริติคอล'], ['-', null],
  ])('ผลเสริม %s → %s', (name, kind) => expect(effectKind(name)).toBe(kind))
  it.each([
    [' ToA12', 'Tide of Ashes'], [' TOA 11', 'Tide of Ashes'], ['Echoes of Phantasm: Flickering Cave Shadows', 'Echoes of Phantasm'],
    [' Surveillance Order: Synex', 'Surveillance'], [' Impression Anomaly', 'Anomaly'], ['Event', null], [null, null],
  ])('ที่มา %s → %s', (source, group) => expect(sourceGroup(source)).toBe(group))
})

describe('readEffects', () => {
  it('ข้ามข้อมูลผิดรูปและตัดช่องว่าง', () => {
    const [first, ...rest] = readEffects([{ piece: 3, name: ' HP', min: '5%', max: '10%' }, null, 'x', { name: 'no piece' }])
    expect(first).toEqual({ piece: 3, name: 'HP', min: '5%', max: '10%' })
    expect(rest).toEqual([])
    expect(readEffects(null)).toEqual([])
    expect(hasEffect({ piece: 1, name: '-', min: '', max: '' })).toBe(false)
  })
})

describe('filterBrands', () => {
  const brand = (name: string, more: Partial<BrandListItem> = {}): BrandListItem =>
    ({ name, rank: 'S', source: null, set_bonus: null, effects: [], release_order: 0, users: [], ...more })
  const list = [
    brand('Old', { release_order: 1, users: ['a', 'b'], effects: [{ piece: 1, name: 'Attack', min: '', max: '' }] }),
    brand('New', { release_order: 3, rank: 'A', source: 'ToA 14', set_bonus: 'เพิ่ม Weakspot' }),
    brand('Mid', { release_order: 2, users: ['a'] }),
  ]
  const names = (f: Partial<typeof NO_FILTER>) => filterBrands(list, { ...NO_FILTER, ...f }).map(b => b.name)
  it('เรียงสามแบบ', () => {
    expect(names({})).toEqual(['Old', 'Mid', 'New'])
    expect(names({ sort: 'latest' })).toEqual(['New', 'Mid', 'Old'])
    expect(names({ sort: 'name' })).toEqual(['Mid', 'New', 'Old'])
  })
  it('กรองจากข้อความ แรงก์ ผลเสริม และที่มา', () => {
    expect(names({ q: 'weakspot' })).toEqual(['New'])
    expect(names({ rank: 'A' })).toEqual(['New'])
    expect(names({ kind: 'ATK' })).toEqual(['Old'])
    expect(names({ source: 'Tide of Ashes' })).toEqual(['New'])
  })
})

it('usersByBrand นับตัวละครละครั้ง', () => {
  const users = usersByBrand([
    { character_id: 'a', slot1_cb_id: 'x', slot2_cb_id: 'x', slot3_cb_id: null },
    { character_id: 'a', slot1_cb_id: 'x', slot2_cb_id: 'y', slot3_cb_id: null },
    { character_id: 'b', slot1_cb_id: 'x', slot2_cb_id: null, slot3_cb_id: null },
  ])
  expect(users.get('x')).toEqual(['a', 'b'])
  expect(users.get('y')).toEqual(['a'])
})
