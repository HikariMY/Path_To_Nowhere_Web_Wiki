import { useCallback, useEffect, useState } from 'react'

export interface Loaded<T> {
  /** null = กำลังโหลดหรือโหลดไม่ได้ (ดู failed) */
  data: T | null
  failed: boolean
  retry: () => void
}

/** เรียกตัวโหลดตอนเปิดหน้า — load ต้องเป็นฟังก์ชันคงที่ (ประกาศนอกคอมโพเนนต์ หรือครอบ useCallback) */
export function useLoaded<T>(load: () => Promise<T>): Loaded<T> {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const [round, setRound] = useState(0)
  useEffect(() => {
    let cancelled = false
    load()
      .then(value => { if (!cancelled) setData(value) })
      .catch((error: unknown) => {
        console.error('โหลดข้อมูลไม่สำเร็จ', error)
        if (!cancelled) setFailed(true)
      })
    return () => { cancelled = true }
  }, [load, round])
  const retry = useCallback(() => { setFailed(false); setRound(r => r + 1) }, [])
  return { data, failed, retry }
}
