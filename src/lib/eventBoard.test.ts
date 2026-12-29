import { describe, expect, it } from 'vitest'
import { castOf, eventLeft, eventPhase, eventSpan, openPools, poolLeads, poolName, splitTitle, stageEvents } from './eventBoard'
import type { EventRow } from '../types/database.types'

const NOW = Date.parse('2026-12-29T05:00Z')
const event = (title: string, start: string | null, end: string | null, more: Partial<EventRow> = {}) => ({
  title, start_date: start, end_date: end, event_type: 'event_new' as EventRow['event_type'], is_featured: false, ...more,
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
  it('ตู้ที่จบแล้วไม่ขึ้น ตู้ใหม่สุดขึ้นก่อน', () => {
    const list = [
      event('rerun', null, '2027-01-05T00:00Z', { event_type: 'gacha_rerun' }),
      event('new', '2026-12-29T09:00Z', '2027-02-03T00:00Z', { event_type: 'gacha_new' }),
      event('gone', null, '2026-12-01T00:00Z', { event_type: 'gacha_new' }),
    ]
    expect(openPools(list, NOW).map(e => e.title)).toEqual(['new', 'rerun'])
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
