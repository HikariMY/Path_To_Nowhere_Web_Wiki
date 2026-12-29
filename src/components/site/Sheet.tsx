import type { ReactNode } from 'react'

interface SheetProps {
  title: ReactNode
  className?: string
  /** ระดับหัวข้อ ให้ต่อจากหัวข้อก่อนหน้าของหน้านั้น */
  level?: 2 | 3
  children: ReactNode
}

/** แผ่นข้อมูลมุมตัดพร้อมแถบหัว */
export function Sheet({ title, className = '', level = 2, children }: SheetProps) {
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section className={`sheet ${className}`}>
      <header><Heading>{title}</Heading></header>
      {children}
    </section>
  )
}
