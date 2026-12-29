import { GACHA_EVENT_TYPES } from './constants'
import type { EventRow } from '../types/database.types'

// ============================================================
// กระดานกิจกรรมหน้าแรก — logic ล้วน เวลาทั้งหมดแสดงเป็นเวลาไทย
// ============================================================

export type EventPhase = 'soon' | 'live' | 'ended'
export type EventTiming = Pick<EventRow, 'start_date' | 'end_date'>

const HOUR = 3_600_000
const DAY = 24 * HOUR
/** กิจกรรมที่เพิ่งจบยังโชว์ต่ออีกกี่วัน */
const KEEP_ENDED_DAYS = 3
const MAX_EVENTS = 4

const thai = (at: number, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', ...options }).format(at)
export const shortDate = (at: number): string => thai(at, { day: 'numeric', month: 'short' })
export const fullDate = (at: number): string => thai(at, { day: 'numeric', month: 'short', year: 'numeric' })
const clockTime = (at: number) => `${thai(at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} น.`

const time = (value: string | null) => (value ? Date.parse(value) : null)

/** ไม่มีวันเริ่ม = เปิดอยู่แล้ว · ไม่มีวันจบ = ถาวร */
export function eventPhase(e: EventTiming, now: number): EventPhase {
  const start = time(e.start_date)
  const end = time(e.end_date)
  if (start !== null && start > now) return 'soon'
  return end !== null && end <= now ? 'ended' : 'live'
}

export const PHASE_LABEL: Record<EventPhase, string> = { soon: 'กำลังจะเริ่ม', live: 'กำลังจัด', ended: 'เพิ่งจบ' }

/** ข้อความเด่น: เหลืออีกเท่าไร หรือเริ่มเมื่อไร */
export function eventLeft(e: EventTiming, now: number): string {
  const start = time(e.start_date)
  if (start !== null && start > now) {
    return start - now < DAY ? `เริ่ม ${clockTime(start)}` : `อีก ${Math.ceil((start - now) / DAY)} วัน`
  }
  const end = time(e.end_date)
  if (end === null) return 'เปิดถาวร'
  if (end <= now) return `จบ ${shortDate(end)}`
  return end - now < DAY ? `จบ ${clockTime(end)}` : `เหลือ ${Math.floor((end - now) / DAY)} วัน`
}

export function eventSpan(e: EventTiming): string {
  const start = time(e.start_date)
  const end = time(e.end_date)
  if (end === null) return start === null ? '' : `เริ่ม ${shortDate(start)}`
  return `${start === null ? 'ไม่ทราบวันเริ่ม' : shortDate(start)} ถึง ${shortDate(end)}`
}

export const isPool = (e: Pick<EventRow, 'event_type'>): boolean => GACHA_EVENT_TYPES.includes(e.event_type)

const PHASE_ORDER: Record<EventPhase, number> = { live: 0, soon: 1, ended: 2 }
/** ประเภทที่ไม่ใช่กิจกรรมให้เล่น จึงไม่ขึ้นเวทีหน้าแรก */
const OFF_STAGE = ['maintenance']

type StageEvent = EventTiming & Pick<EventRow, 'event_type' | 'is_featured'>

/** กิจกรรมบนเวที: กำลังจัด → กำลังจะเริ่ม → เพิ่งจบไม่เกิน 3 วัน · ตัวที่ติดดาวและมีกำหนดจบขึ้นก่อนในกลุ่ม */
export function stageEvents<T extends StageEvent>(events: readonly T[], now: number): T[] {
  const rank = (e: T) => [PHASE_ORDER[eventPhase(e, now)], e.end_date ? 0 : 1, e.is_featured ? 0 : 1, -(time(e.start_date) ?? 0)]
  return events
    .filter(e => !isPool(e) && !OFF_STAGE.includes(e.event_type))
    .filter(e => eventPhase(e, now) !== 'ended' || (time(e.end_date) ?? 0) > now - KEEP_ENDED_DAYS * DAY)
    .map(e => ({ e, r: rank(e) }))
    .sort((a, b) => a.r.map((v, i) => v - b.r[i]).find(d => d !== 0) ?? 0)
    .slice(0, MAX_EVENTS)
    .map(x => x.e)
}

/** ตู้ที่เปิดอยู่หรือกำลังจะเปิด ตู้ใหม่สุดขึ้นก่อน */
export function openPools<T extends EventTiming & Pick<EventRow, 'event_type'>>(events: readonly T[], now: number): T[] {
  return events
    .filter(e => isPool(e) && eventPhase(e, now) !== 'ended')
    .sort((a, b) => (time(b.start_date) ?? 0) - (time(a.start_date) ?? 0))
}

/** "ชื่อกิจกรรม — ชื่อรอง" ในฐานข้อมูล → แยกให้ชื่อหลักสั้นพอเป็นตัวใหญ่ */
export function splitTitle(title: string): { main: string; sub: string } {
  const [main, ...rest] = title.split(/\s+[—–]\s+/)
  return { main: main.trim(), sub: rest.join(', ').trim() }
}

/** ชื่อบนการ์ดตู้: ตัดคำว่า "กาชา" / "ตู้" นำหน้า เพราะอยู่ในหัวข้อกาชาแล้ว */
export const poolName = (title: string): string => title.replace(/^(กาชา|ตู้คู่|ตู้)\s*/, '').trim() || title

/** ตัวเด่นของตู้ = แรงก์ S ทุกตัวในลำดับที่แอดมินใส่ (สูงสุด 2) ไม่มี S ใช้ตัวแรก */
export function poolLeads<T extends { rarity: string }>(cast: readonly T[]): T[] {
  const top = cast.filter(c => c.rarity === 'S').slice(0, 2)
  return top.length > 0 ? top : cast.slice(0, 1)
}

export function castOf<T extends { id: string }>(ids: readonly string[] | null, byId: ReadonlyMap<string, T>): T[] {
  return (ids ?? []).flatMap(id => byId.get(id) ?? [])
}
