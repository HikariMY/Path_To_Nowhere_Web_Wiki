import { describe, expect, it } from 'vitest'
import { clearFilter, filterRoster, readFilter, togglePick, writeFilter } from './rosterFilter'
import type { SiteCharacter } from './siteRoster'

const char = (name: string, more: Partial<SiteCharacter> = {}): SiteCharacter => ({
  id: name, slug: name, name, rarity: 'S', job_class: 'guard', faction: 'justice', stats: {}, tags: [], ability_tags: [],
  is_unreleased: false, is_limited: false, portrait_url: null, portrait_pos: null, portrait_zoom: null, splash_url: null,
  release_order: 0, has_reforge: false, ...more,
} as unknown as SiteCharacter)

const read = (query: string) => readFilter(new URLSearchParams(query))

describe('ตัวกรองใน URL', () => {
  it('อ่านแล้วเขียนกลับได้ค่าเดิม', () => {
    const query = 'q=a&rank=S&class=guard&alignment=justice&tag=Burn&tag=Stun&reforge=1&view=table&sort=attack&dir=asc'
    expect(writeFilter(read(query)).toString()).toBe(query)
  })
  it('ค่าเริ่มต้นไม่ขึ้นใน URL และค่ามั่วถูกทิ้ง', () => {
    expect(writeFilter(read('sort=toString&dir=up&view=x')).toString()).toBe('')
  })
  it('ล้างตัวกรองแต่คงมุมมองกับการเรียง', () => {
    expect(writeFilter(clearFilter(read('q=a&tag=Burn&view=table&sort=name'))).toString()).toBe('view=table&sort=name')
  })
})

describe('filterRoster', () => {
  const roster = [
    char('Zoya', { release_order: 1, ability_tags: ['Burn', 'Stun'], stats: { attack: { max: '300' } }, has_reforge: true }),
    char('Anne', { release_order: 2, ability_tags: ['Burn'], rarity: 'A', stats: { attack: { max: '1,000' } }, tags: ['MBCC-S-024'] }),
    char('Nox', { release_order: 3, job_class: 'fury', faction: 'evil' }),
  ]
  const names = (query: string) => filterRoster(roster, read(query)).map(c => c.name)
  it('แท็กต้องมีครบทุกข้อ', () => {
    expect(names('tag=Burn')).toEqual(['Anne', 'Zoya'])
    expect(names('tag=Burn&tag=Stun')).toEqual(['Zoya'])
  })
  it('ค้นจากชื่อหรือรหัส และกรองร่วมกันได้', () => {
    expect(names('q=s-024')).toEqual(['Anne'])
    expect(names('class=fury&alignment=evil')).toEqual(['Nox'])
    expect(names('reforge=1')).toEqual(['Zoya'])
    expect(names('rank=S&q=anne')).toEqual([])
  })
  it('เรียงตามล่าสุด ชื่อ และสเตตัส โดยตัวที่ไม่มีค่าอยู่ท้าย', () => {
    expect(names('')).toEqual(['Nox', 'Anne', 'Zoya'])
    expect(names('sort=name')).toEqual(['Anne', 'Nox', 'Zoya'])
    expect(names('sort=attack')).toEqual(['Anne', 'Zoya', 'Nox'])
  })
})

describe('togglePick', () => {
  it('เลือกได้สูงสุด 3 คน กดซ้ำเอาออก', () => {
    expect(togglePick(['a'], 'b')).toEqual(['a', 'b'])
    expect(togglePick(['a', 'b', 'c'], 'd')).toBeNull()
    expect(togglePick(['a', 'b', 'c'], 'b')).toEqual(['a', 'c'])
  })
})
