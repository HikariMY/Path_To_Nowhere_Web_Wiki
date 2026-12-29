import { MAX_SKILL_LEVEL } from '../../lib/skillText'
import { entryKey, type TermEntry } from '../../lib/terms'
import { FileDialog } from './FileDialog'
import { InlineText } from './RichText'

const LEAD: Record<TermEntry['kind'], string> = { effect: 'เอฟเฟกต์จาก', skill: 'ช่อง', mention: 'พูดถึงใน', common: 'สถานะทั่วไปของเกม' }

/** ชื่อที่ถูกอ้างถึงมาจากสกิลไหน และทำอะไร */
export function TermDialog({ entry, tag, onTag, onClose }: {
  entry: TermEntry
  /** แท็กกลางชื่อเดียวกัน ถ้ามี */
  tag?: string
  onTag: (tag: string) => void
  onClose: () => void
}) {
  const { source } = entry
  return (
    <FileDialog title={entry.title} onClose={onClose}>
      {entry.kind === 'common' ? <p className="cf-soft">{LEAD.common}</p> : <div className="cf-from">
        {source.icon_url && <img src={source.icon_url} alt="" />}
        <p>
          <small>{LEAD[entry.kind]}</small>
          <strong>{entry.kind === 'skill' ? source.slot : source.name}</strong>
          {entry.kind !== 'skill' && source.slot && source.slot !== source.name && <span>{source.slot}</span>}
        </p>
      </div>}
      {entry.sections.map((s, i) => (
        <p key={i} className="cf-text">
          {s.kind === 'effect' && <strong>{s.name}: </strong>}
          <InlineText parts={s.body} from={entryKey(entry)} />
        </p>
      ))}
      {source.leveled && entry.sections.some(s => s.body.some(p => p.kind === 'num')) && <p className="cf-soft cf-small">ตัวเลขที่ Lv.{MAX_SKILL_LEVEL}</p>}
      {tag && <button type="button" className="cf-btn" onClick={() => onTag(tag)}>ดูแท็ก {tag} และตัวอื่นที่มี</button>}
    </FileDialog>
  )
}
