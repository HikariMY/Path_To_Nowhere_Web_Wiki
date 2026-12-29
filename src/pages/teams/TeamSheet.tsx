import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CharCard } from '../../components/site/cards'
import type { SiteCharacter } from '../../lib/siteRoster'
import { CB_PIECE_LABEL, memberCrimebrands, type CbSlotView, type TeamMember } from '../../lib/team'
import type { Brand } from '../crimebrands/brandData'
import type { TeamView } from './teamData'

export interface TeamLookup {
  byId: ReadonlyMap<string, SiteCharacter>
  brandById: ReadonlyMap<string, Brand>
  buildById: Parameters<typeof memberCrimebrands>[1]
}

/** หนึ่งทีม: การ์ดตัวละครกับ Crimebrand ที่ใส่ · title เป็นลิงก์ในหน้ารวม */
export function TeamSheet({ team, lookup, title, children }: { team: TeamView; lookup: TeamLookup; title?: ReactNode; children?: ReactNode }) {
  return (
    <section className="sheet" aria-label={team.title}>
      {title && <header><h2>{title}</h2></header>}
      {team.description && <p className="soft pad td">{team.description}</p>}
      {children}
      <ul className="mems">
        {team.members.map(m => {
          const character = lookup.byId.get(m.character_id)
          return (
            <li key={m.character_id}>
              {character ? <CharCard character={character} /> : <p className="soft small">ตัวละครนี้ถูกลบ</p>}
              <Kit member={m} lookup={lookup} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** ชิ้นที่ใส่ เช่น "I II" · ชิ้นเดียวกันหลายช่องเป็น "I x2" */
function pieceText(slots: readonly CbSlotView[]): string {
  const pieces = slots.flatMap(s => (s.piece ? [s.piece] : []))
  return [...new Set(pieces)].sort()
    .map(p => { const n = pieces.filter(x => x === p).length; return CB_PIECE_LABEL[p - 1] + (n > 1 ? ` x${n}` : '') })
    .join(' ')
}

/** Crimebrand ชุดเดียวกันหลายช่องรวมเป็นบรรทัดเดียว */
function Kit({ member, lookup }: { member: TeamMember; lookup: TeamLookup }) {
  const { slots, buildName } = memberCrimebrands(member, lookup.buildById)
  const ids = [...new Set(slots.map(s => s.cb_id))]
  const worn = ids.flatMap(id => {
    const brand = lookup.brandById.get(id)
    return brand ? [{ brand, used: slots.filter(s => s.cb_id === id) }] : []
  })
  if (worn.length === 0) return <div className="kit"><p className="soft small">ยังไม่ระบุ Crimebrand</p></div>
  return (
    <div className="kit">
      {buildName && <p className="soft small">{buildName}</p>}
      {worn.map(({ brand, used }) => (
        <Link key={brand.id} to={`/crimebrands/${brand.slug}`}>
          {brand.icon_url ? <img src={brand.icon_url} alt="" loading="lazy" /> : <span />}
          <span>{brand.name} <b>{pieceText(used) || (used.length > 1 ? `x${used.length}` : '')}</b></span>
        </Link>
      ))}
    </div>
  )
}
