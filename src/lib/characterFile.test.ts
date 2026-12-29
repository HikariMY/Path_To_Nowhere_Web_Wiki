import { describe, expect, it } from 'vitest'
import {
  classmates, materialSteps, materialTotals, neighbours, parseAmount, sectionFromParams, sectionSearch,
  statPeers, statStanding, statValue, type RosterCharacter,
} from './characterFile'

const p = (q: string) => new URLSearchParams(q)
const char = (id: string, over: Partial<RosterCharacter> = {}): RosterCharacter => ({
  id, slug: id, name: id, rarity: 'S', job_class: 'fury', is_unreleased: false, portrait_url: null,
  portrait_pos: null, portrait_zoom: null, release_order: 1, stats: { attack: { min: '10', max: '100' } }, ...over,
} as RosterCharacter)

describe('sectionFromParams', () => {
  it('opens Reforge for old shared build links', () => {
    expect(sectionFromParams(p('build=a.b&ex=1'), true)).toBe('reforge')
  })
  it('lets an explicit page win over the build that is still in the URL', () => {
    expect(sectionFromParams(p('tab=info&build=a.b'), true)).toBe('info')
    expect(sectionFromParams(p('tab=guides&src=cn'), true)).toBe('guides')
  })
  it('falls back to the first page when Reforge is missing or the name is unknown', () => {
    expect(sectionFromParams(p('build=a'), false)).toBe('info')
    expect(sectionFromParams(p('tab=reforge'), false)).toBe('info')
    expect(sectionFromParams(p('tab=nope'), true)).toBe('info')
  })
})

describe('sectionSearch', () => {
  it('keeps the first page clean and carries a build along', () => {
    expect(sectionSearch(p('tab=skills'), 'info')).toBe('')
    expect(sectionSearch(p(''), 'skills')).toBe('?tab=skills')
    const back = sectionSearch(p('tab=reforge&build=a.b'), 'info')
    expect(sectionFromParams(p(back), true)).toBe('info')
    expect(p(back).get('build')).toBe('a.b')
  })
  it('drops the guide source everywhere except on the guides page itself', () => {
    expect(sectionSearch(p('tab=guides&src=cn'), 'guides')).toBe('?tab=guides&src=cn')
    expect(sectionSearch(p('tab=guides&src=cn'), 'skills')).toBe('?tab=skills')
  })
})

describe('stats', () => {
  it('reads numbers written as text and rejects blanks', () => {
    expect(statValue({ attack: { min: '1,234', max: 5 } }, 'attack', 'min')).toBe(1234)
    expect(statValue({ attack: { min: '' } }, 'attack', 'min')).toBeNull()
    expect(statValue(null, 'attack', 'max')).toBeNull()
  })
  it('ranks inside the same class and rank, ties share a place', () => {
    const self = char('me', { is_unreleased: true })
    const roster = [self, char('a', { stats: { attack: { max: '200' } } }), char('b'), char('soon', { is_unreleased: true }), char('other', { job_class: 'guard' })]
    const peers = statPeers(roster, self)
    expect(peers.map(c => c.id)).toEqual(['me', 'a', 'b'])
    expect(statStanding(100, peers, 'attack', 'max')).toEqual({ place: 2, share: 0.5 })
  })
})

describe('materials', () => {
  const raw = {
    rank_up: [{ label: 'Ascension 1', items: [{ name: 'Coin', image_url: 'c.png', amount: '12k' }, { name: '', image_url: '', amount: '' }] }],
    skills: [{ label: 'Other', items: [{ name: 'Coin', image_url: 'c.png', amount: '1.5m' }] }, { label: 'ว่าง', items: [] }],
  }
  it('drops empty slots and adds the rest up', () => {
    const steps = materialSteps(raw)
    expect(steps.map(s => s.label)).toEqual(['Ascension 1', 'Other'])
    expect(materialTotals(steps)).toEqual([{ name: 'Coin', image_url: 'c.png', total: 1_512_000 }])
  })
  it('gives no total when one amount cannot be read', () => {
    expect(parseAmount('หลายชิ้น')).toBeNull()
    expect(materialTotals([{ label: '', items: [{ name: 'x', image_url: 'x', amount: '?' }] }])).toBeNull()
    expect(materialSteps(null)).toEqual([])
  })
})

describe('roster', () => {
  const roster = [char('new'), char('me'), char('old', { rarity: 'A' })]
  it('finds the neighbours by release', () => {
    expect(neighbours(roster, 'me')).toMatchObject({ newer: { id: 'new' }, older: { id: 'old' } })
    expect(neighbours(roster, 'gone')).toEqual({ newer: null, older: null })
  })
  it('groups classmates with the same rank first', () => {
    expect(classmates(roster, char('old', { rarity: 'A' })).map(g => g.rank)).toEqual(['S'])
    expect(classmates(roster, roster[1]).map(g => [g.rank, g.list.length])).toEqual([['S', 1], ['A', 1]])
  })
})
