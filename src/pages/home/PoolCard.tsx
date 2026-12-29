import { Art, CharCard } from '../../components/site/cards'
import { castOf, eventLeft, eventSpan, poolLeads, poolName } from '../../lib/eventBoard'
import { EVENT_TYPE_LABEL } from '../../lib/constants'
import type { SiteCharacter } from '../../lib/siteRoster'
import type { EventRow } from '../../types/database.types'

const FEW = 3
/** ชื่อยาวกว่านี้ใช้ตัวอักษรเล็กลงบนจอกว้าง ให้วันที่อยู่บรรทัดเดียวกันได้ */
const LONG_NAME = 24

export function PoolCard({ event, byId, now }: { event: EventRow; byId: ReadonlyMap<string, SiteCharacter>; now: number }) {
  const cast = castOf(event.featured_character_ids, byId)
  const leads = poolLeads(cast)
  const name = poolName(event.title)
  return (
    <article className={`sheet pool${cast.length < FEW ? ' few' : ''}${name.length > LONG_NAME ? ' long' : ''}`}>
      <div className={`pb n${leads.length || 1}`}>
        {leads.length > 0
          ? leads.map(c => <div key={c.id}><Art character={c} /></div>)
          : event.banner_url && <div><img src={event.banner_url} alt="" loading="lazy" style={{ objectPosition: event.image_position || undefined }} /></div>}
        <div className="pt">
          <div><h3 className="nm1">{name}</h3><p>{EVENT_TYPE_LABEL[event.event_type]}</p></div>
          <p className="when"><b>{eventLeft(event, now)}</b><span>{eventSpan(event)}</span></p>
        </div>
      </div>
      {cast.length > 0 && <div className="pw">{cast.map(c => <CharCard key={c.id} character={c} />)}</div>}
    </article>
  )
}
