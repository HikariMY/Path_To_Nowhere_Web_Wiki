import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { JOB_CLASS_LABEL, TENDENCY_ICON } from '../../lib/constants'
import { artOf, type SiteCharacter } from '../../lib/siteRoster'

export type ArtCharacter = Pick<SiteCharacter, 'portrait_url' | 'splash_url' | 'portrait_pos' | 'portrait_zoom'>
export type CardCharacter = ArtCharacter & Pick<SiteCharacter, 'slug' | 'name' | 'rarity' | 'job_class'>

const DEFAULT_FOCUS = '50% 20%'

interface ArtProps {
  character: ArtCharacter
  className?: string
  eager?: boolean
  /** กรอบใหญ่: โชว์ภาพเต็ม ไม่ซูมเข้าหน้า */
  whole?: boolean
}

/** ภาพตัวละครที่เล็งหน้าไว้ตามที่แอดมินตั้ง */
export function Art({ character, className, eager = false, whole = false }: ArtProps) {
  const src = artOf(character)
  const at = character.portrait_pos || DEFAULT_FOCUS
  if (!src) return null
  return (
    <img
      className={className}
      src={src}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      style={whole ? { objectPosition: at } : { objectPosition: at, transformOrigin: at, transform: `scale(${character.portrait_zoom ?? 1})` }}
    />
  )
}

export function Rank({ rank }: { rank: string }) {
  return <span className={`rk ${rank}`} role="img" aria-label={`แรงก์ ${rank}`}>{rank}</span>
}

export function ClassTag({ jobClass }: { jobClass: string }) {
  return (
    <span className="cls1">
      {TENDENCY_ICON[jobClass] && <img src={TENDENCY_ICON[jobClass]} alt="" />}
      {JOB_CLASS_LABEL[jobClass] ?? jobClass}
    </span>
  )
}

export const Face = ({ character }: { character: ArtCharacter }) => <span className="face"><Art character={character} /></span>

/** เนื้อในของการ์ดตัวละคร ใช้ในลิงก์หรือปุ่มที่มีคลาส "card cut" */
export function CardFace({ character, note }: { character: CardCharacter; note?: ReactNode }) {
  return (
    <>
      <Art character={character} />
      <Rank rank={character.rarity} />
      {TENDENCY_ICON[character.job_class] && (
        <img className="cl" src={TENDENCY_ICON[character.job_class]} alt={JOB_CLASS_LABEL[character.job_class] ?? ''} />
      )}
      <span className="nm"><BreakName name={character.name} />{note && <span className="tag">{note}</span>}</span>
    </>
  )
}

/** การ์ดตัวละครมาตรฐานของทุกหน้า */
export function CharCard({ character, note }: { character: CardCharacter; note?: ReactNode }) {
  return <Link className="card cut" to={`/characters/${character.slug}`}><CardFace character={character} note={note} /></Link>
}

/** ชื่อแบบ A·B ให้ตัดบรรทัดหลังจุดได้ */
export function BreakName({ name }: { name: string }) {
  const [head, ...rest] = name.split('·')
  return <>{head}{rest.map((part, i) => <span key={i}>·<wbr />{part}</span>)}</>
}
