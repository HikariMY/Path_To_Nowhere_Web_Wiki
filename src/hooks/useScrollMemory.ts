import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/** ใส่ใน state ของลิงก์ที่ไม่ควรเด้งขึ้นบนสุด */
export const KEEP_SCROLL = { keepScroll: true } as const
/** ใส่ใน state ของลิงก์ที่ต้องขึ้นบนสุดแม้อยู่หน้าเดิม เช่น ผลค้นหาที่เปลี่ยนแค่ตัวกรอง */
export const TO_TOP = { toTop: true } as const
const GIVE_UP_AFTER = 1500

const has = (state: unknown, flag: 'keepScroll' | 'toTop'): boolean =>
  typeof state === 'object' && state !== null && (state as Record<string, unknown>)[flag] === true

/** เปิดหน้าใหม่ = เริ่มจากบนสุด · กดย้อนกลับ = กลับไปจุดที่เลื่อนค้างไว้ (รอจนข้อมูลขึ้นครบพอให้เลื่อนถึง) */
export function useScrollMemory(): void {
  const { key, pathname, hash, state } = useLocation()
  const type = useNavigationType()
  const spots = useRef(new Map<string, number>())
  const lastPath = useRef(pathname)

  useEffect(() => {
    const before = history.scrollRestoration
    history.scrollRestoration = 'manual'
    return () => { history.scrollRestoration = before }
  }, [])

  useEffect(() => {
    const seen = spots.current
    const save = () => { seen.set(key, window.scrollY) }
    // หน้าที่ไม่ได้เลื่อนเลยก็ต้องจำจุดไว้ ไม่งั้นย้อนกลับมาจะเด้งขึ้นบนสุด
    if (!seen.has(key)) save()
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [key])

  useLayoutEffect(() => {
    const moved = lastPath.current !== pathname
    lastPath.current = pathname
    if (hash || (!moved && !(type === 'PUSH' && has(state, 'toTop')))) return
    if (type !== 'POP') {
      if (!has(state, 'keepScroll')) window.scrollTo(0, 0)
      return
    }
    const target = spots.current.get(key) ?? 0
    const startedAt = performance.now()
    let frame = 0
    const settle = () => {
      window.scrollTo(0, target)
      const reached = Math.abs(window.scrollY - target) < 2
      if (!reached && performance.now() - startedAt < GIVE_UP_AFTER) frame = requestAnimationFrame(settle)
    }
    settle()
    const stop = () => cancelAnimationFrame(frame)
    // ผู้ใช้เลื่อนเองระหว่างรอ = เลิกดึงกลับ
    window.addEventListener('wheel', stop, { passive: true, once: true })
    window.addEventListener('touchmove', stop, { passive: true, once: true })
    return () => {
      stop()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchmove', stop)
    }
  }, [key, pathname, hash, state, type])
}
