import { describe, expect, it } from 'vitest'
import { castOf, eventLeft, eventPhase, eventSpan, heroSlides, openPools, poolLeads, poolName, splitTitle, stageEvents } from './eventBoard'
import type { EventRow } from '../types/database.types'

const NOW = Date.parse('2026-12-29T05:00Z')
const event = (title: string, start: string | null, end: string | null, more: Partial<EventRow> = {}) => ({
  title, start_date: start, end_date: end, event_type: 'event_new' as EventRow['event_type'], is_featured: false, banner_url: null, featured_character_ids: null, ...more,
})

describe('เวลาอีเวนต์', () => {
  it('บอกช่วงของอีเวนต์ รวมกรณีไม่มีวันเริ่มหรือวันจบ', () => {
    expect(eventPhase(event('', '2026-12-29T09:00Z', null), NOW)).toBe('soon')
    expect(eventPhase(event('', null, '2027-01-05T08:59Z'), NOW)).toBe('live')
    expect(eventPhase(event('', null, null), NOW)).toBe('live')
    expect(eventPhase(event('', null, '2026-12-29T05:00Z'), NOW)).toBe('ended')
  })
  it('เหลือไม่ถึงวันบอกเป็นเวลาไทย เกินวันบอกจำนวนวัน', () => {
    expect(eventLeft(event('', '2026-12-29T09:00Z', '2027-02-02T23:59Z'), NOW)).toBe('เริ่ม 16:00 น.')
    expect(eventLeft(event('', '2027-01-01T05:00Z', null), NOW)).toBe('อีก 3 วัน')
    expect(eventLeft(event('', null, '2026-12-29T08:59Z'), NOW)).toBe('จบ 15:59 น.')
    expect(eventLeft(event('', null, '2027-01-05T08:59Z'), NOW)).toBe('เหลือ 7 วัน')
    expect(eventLeft(event('', null, null), NOW)).toBe('เปิดถาวร')
  })
  it('ช่วงวันที่', () => {
    expect(eventSpan(event('', null, '2027-01-05T08:59Z'))).toBe('ไม่ทราบวันเริ่ม ถึง 5 ม.ค.')
    expect(eventSpan(event('', '2026-12-08T09:00Z', '2026-12-29T08:59Z'))).toBe('8 ธ.ค. ถึง 29 ธ.ค.')
    expect(eventSpan(event('', null, null))).toBe('')
  })
})

describe('เลือกอีเวนต์ขึ้นหน้าแรก', () => {
  it('กำลังจัด → กำลังจะเริ่ม → เพิ่งจบ และตัดของเก่า ตู้ กับปิดปรับปรุงออก', () => {
    const list = [
      event('ended', '2026-12-01T00:00Z', '2026-12-28T00:00Z'),
      event('old', '2026-11-01T00:00Z', '2026-12-20T00:00Z'),
      event('soon', '2026-12-30T00:00Z', '2027-01-20T00:00Z'),
      event('forever', null, null),
      event('live', '2026-12-08T00:00Z', '2026-12-30T00:00Z'),
      event('pool', null, '2027-01-05T00:00Z', { event_type: 'gacha_rerun' }),
      event('fix', null, '2027-01-05T00:00Z', { event_type: 'maintenance' }),
    ]
    expect(stageEvents(list, NOW).map(e => e.title)).toEqual(['live', 'forever', 'soon', 'ended'])
  })
  it('อีเวนต์ที่ไม่มีภาพไปต่อท้ายอันที่มีภาพ แต่ดาวยังดันขึ้นก่อนได้', () => {
    const open = (title: string, start: string, more: Partial<EventRow> = {}) => event(title, start, '2027-02-01T00:00Z', more)
    const list = [
      open('bare', '2026-12-28T00:00Z'),
      open('cast', '2026-12-20T00:00Z', { featured_character_ids: ['a'] }),
      open('banner', '2026-12-21T00:00Z', { banner_url: 'x.webp' }),
    ]
    expect(stageEvents(list, NOW).map(e => e.title)).toEqual(['banner', 'cast', 'bare'])
    expect(stageEvents([...list, open('star', '2026-12-01T00:00Z', { is_featured: true })], NOW)[0].title).toBe('star')
  })
  it('ตู้ที่จบแล้วไม่ขึ้น ตู้ที่เปิดอยู่มาก่อนตู้ที่ยังไม่เริ่ม', () => {
    const list = [
      event('rerun', null, '2027-01-05T00:00Z', { event_type: 'gacha_rerun' }),
      event('new', '2026-12-29T09:00Z', '2027-02-03T00:00Z', { event_type: 'gacha_new' }),
      event('gone', null, '2026-12-01T00:00Z', { event_type: 'gacha_new' }),
    ]
    expect(openPools(list, NOW).map(e => e.title)).toEqual(['rerun', 'new'])
  })
  it('ตู้ที่เปิดพร้อมกัน: ติดดาวก่อน แล้วตู้ใหม่ก่อนรีรัน', () => {
    const open = (title: string, more: Partial<EventRow>) => event(title, '2026-12-20T09:00Z', '2027-02-01T00:00Z', more)
    const list = [
      open('rerun', { event_type: 'gacha_rerun' }),
      open('new', { event_type: 'gacha_new' }),
      open('star', { event_type: 'gacha_rerun', is_featured: true }),
    ]
    expect(openPools(list, NOW).map(e => e.title)).toEqual(['star', 'new', 'rerun'])
  })
  it('สไลด์ใหญ่: อีเวนต์ ตู้ที่ไม่ซ้ำตัวเด่น แล้วตัวที่เพิ่งจบ', () => {
    const list = [
      event('ended', null, '2026-12-28T00:00Z', { featured_character_ids: ['d'] }),
      event('same lead', null, '2027-02-01T00:00Z', { event_type: 'gacha_new', featured_character_ids: ['a'] }),
      event('pair', null, '2027-01-20T00:00Z', { event_type: 'gacha_new', featured_character_ids: ['a', 'z'] }),
      event('soon lead', null, '2027-01-20T00:00Z', { event_type: 'gacha_new', featured_character_ids: ['s'] }),
      event('soon', '2027-01-01T00:00Z', '2027-02-01T00:00Z', { featured_character_ids: ['s'] }),
      event('ended lead', null, '2027-01-05T00:00Z', { event_type: 'gacha_rerun', featured_character_ids: ['d'] }),
      event('no cast', null, '2027-01-05T00:00Z', { event_type: 'gacha_rerun', featured_character_ids: null }),
      event('live', null, '2027-02-01T00:00Z', { featured_character_ids: ['a'] }),
    ]
    expect(heroSlides(list, NOW, e => e.featured_character_ids ?? []).map(e => e.title)).toEqual(['live', 'soon', 'pair', 'soon lead', 'ended lead', 'no cast'])
    expect(heroSlides(list.slice(0, 2), NOW, e => e.featured_character_ids ?? []).map(e => e.title)).toEqual(['same lead', 'ended'])
    const many = Array.from({ length: 9 }, (_, i) => event(`${i}`, null, '2027-02-01T00:00Z'))
    expect(heroSlides(many, NOW, e => e.featured_character_ids ?? [])).toHaveLength(6)
  })
})

describe('ชื่อและตัวละครของตู้', () => {
  it('แยกชื่อหลักกับชื่อรอง และตัดคำว่ากาชา', () => {
    expect(splitTitle('Narcissus in Porcelain — Folly Folio')).toEqual({ main: 'Narcissus in Porcelain', sub: 'Folly Folio' })
    expect(splitTitle('Gunsmoke, Lead and Roses')).toEqual({ main: 'Gunsmoke, Lead and Roses', sub: '' })
    expect(poolName('ตู้คู่ Jelena และ Synex')).toBe('Jelena และ Synex')
    expect(poolName('กาชา')).toBe('กาชา')
  })
  it('คงลำดับที่แอดมินใส่ และข้ามตัวที่ไม่มีแล้ว', () => {
    const byId = new Map([['a', { id: 'a', rarity: 'A' }], ['b', { id: 'b', rarity: 'S' }]])
    const cast = castOf(['b', 'gone', 'a'], byId)
    expect(cast.map(c => c.id)).toEqual(['b', 'a'])
    expect(poolLeads(cast).map(c => c.id)).toEqual(['b'])
    expect(poolLeads([{ rarity: 'A' }, { rarity: 'B' }])).toHaveLength(1)
    expect(castOf(null, byId)).toEqual([])
  })
})
