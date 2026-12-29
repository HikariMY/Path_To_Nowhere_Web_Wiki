import { createContext } from 'react'
import type { TermIndex } from '../../lib/terms'

export interface Terms {
  index: TermIndex
  /** คืนตัวเปิดหน้าต่างถ้าชื่อนั้นมีที่มาให้ดู · from = placeKey หรือ entryKey ของข้อความที่กำลังอ่านอยู่ */
  open: (term: string, from?: string) => (() => void) | null
}

/** หน้าตัวละครเท่านั้นที่ใส่ค่า ที่อื่นข้อความจะไม่มีลิงก์ */
export const TermsContext = createContext<Terms | null>(null)
