import type { ReactNode } from 'react'

/** หน้าที่เป็นข้อความล้วน เช่น เครดิตและนโยบาย */
export function DocPage({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="pd">
      <div className="wrap doc">
        <header><h1 className="pg">{title}</h1><p className="soft">{note}</p></header>
        {children}
      </div>
    </div>
  )
}

export function DocSection({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2>{title}</h2><div>{children}</div></section>
}
