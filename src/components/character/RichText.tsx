import { Fragment, useContext } from 'react'
import { parseInline, type Inline } from '../../lib/skillText'
import { TermsContext } from './termsContext'

/** แสดงชิ้นข้อความที่แยกแล้ว ชื่อที่รู้ที่มากดดูต่อได้ · slots = ลิงก์คำว่าอัลติเมท สกิลติดตัว 1 ด้วย */
export function InlineText({ parts, slots = false, from, plain = false }: {
  parts: readonly Inline[]
  slots?: boolean
  /** placeKey ของข้อความนี้ กันลิงก์ที่พากลับมาที่เดิม */
  from?: string
  /** ข้อความที่อยู่ในปุ่ม หรือเป็นของตัวละครอื่น ห้ามมีลิงก์ */
  plain?: boolean
}) {
  const context = useContext(TermsContext)
  const terms = plain ? null : context
  const shown = terms ? terms.index.link(parts, slots) : parts
  return shown.map((part, i) => {
    if (part.kind === 'text') return <Fragment key={i}>{part.text}</Fragment>
    if (part.kind === 'num') return <b key={i} className="cf-num">{part.text}</b>
    const open = terms?.open(part.text, from)
    if (open) return <button key={i} type="button" className="cf-term" aria-haspopup="dialog" onClick={open}>{part.text}</button>
    // ชื่อที่จับได้เองแต่ไม่มีที่ให้ไป ปล่อยเป็นข้อความธรรมดา
    if (!parts.includes(part)) return <Fragment key={i}>{part.text}</Fragment>
    return <mark key={i}>{part.text}</mark>
  })
}

/** ข้อความจากฐานข้อมูลที่มี [ชื่อเฉพาะ] และ *(ตัวเลข) */
export function RichText({ text, slots = true, from, plain }: { text: string; slots?: boolean; from?: string; plain?: boolean }) {
  return <InlineText parts={parseInline(text)} slots={slots} from={from} plain={plain} />
}
