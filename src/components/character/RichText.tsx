import { Fragment } from 'react'
import { parseInline, type Inline } from '../../lib/skillText'

/** แสดงชิ้นข้อความที่แยกแล้ว · onTerm คืนตัวจัดการถ้าคำนั้นกดดูต่อได้ */
export function InlineText({ parts, onTerm }: {
  parts: readonly Inline[]
  onTerm?: (term: string) => (() => void) | null
}) {
  return parts.map((part, i) => {
    if (part.kind === 'text') return <Fragment key={i}>{part.text}</Fragment>
    if (part.kind === 'num') return <b key={i} className="cf-num">{part.text}</b>
    const open = onTerm?.(part.text)
    return open
      ? <button key={i} type="button" className="cf-term" onClick={open}>{part.text}</button>
      : <mark key={i}>{part.text}</mark>
  })
}

/** ข้อความจากฐานข้อมูลที่มี [ชื่อเฉพาะ] และ *(ตัวเลข) */
export function RichText({ text, onTerm }: { text: string; onTerm?: (term: string) => (() => void) | null }) {
  return <InlineText parts={parseInline(text)} onTerm={onTerm} />
}
