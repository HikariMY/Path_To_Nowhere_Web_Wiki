import { Link } from 'react-router-dom'
import type { RosterCharacter } from '../../lib/characterFile'
import { tagStyle } from '../../lib/tagHue'
import { FileDialog } from './FileDialog'
import { Portrait, TagIcon } from './parts'

const SHOWN = 12

/** ความหมายของแท็ก และคนอื่นที่มีแท็กเดียวกัน (ตัวที่ออกแล้วขึ้นก่อน) */
export function TagDialog({ tag, description, roster, onClose }: {
  tag: string
  description?: string
  /** ไม่รวมตัวที่กำลังเปิดอยู่ */
  roster: readonly RosterCharacter[]
  onClose: () => void
}) {
  const having = roster.filter(c => ((c.ability_tags as string[] | null) ?? []).includes(tag))
  const ordered = [...having].sort((a, b) => Number(a.is_unreleased) - Number(b.is_unreleased))
  return (
    <FileDialog title={<span className="cf-tag-title" style={tagStyle(tag)}><TagIcon tag={tag} />{tag}</span>} onClose={onClose}>
      <p>{description || 'ยังไม่มีคำอธิบายของแท็กนี้'}</p>
      {ordered.length > 0 && (
        <>
          <h3>คนอื่นที่มีแท็กนี้ {ordered.length} คน</h3>
          <div className="cf-faces">
            {ordered.slice(0, SHOWN).map(c => (
              <Link key={c.id} to={`/characters/${c.slug}`} onClick={onClose}><Portrait character={c} className="cf-face" /><span>{c.name}</span></Link>
            ))}
          </div>
        </>
      )}
    </FileDialog>
  )
}
