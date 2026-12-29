import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Art } from '../../components/site/cards'
import { Icon } from '../../components/shell/Icon'
import { castOf, eventLeft, eventPhase, eventSpan, PHASE_LABEL, splitTitle, stageEvents } from '../../lib/eventBoard'
import { postUrl } from '../../lib/officialPosts'
import type { SiteCharacter } from '../../lib/siteRoster'
import type { EventRow, OfficialPostRow } from '../../types/database.types'

interface StageProps {
  events: readonly EventRow[]
  byId: ReadonlyMap<string, SiteCharacter>
  posts: readonly OfficialPostRow[]
  now: number
  failed: boolean
}

/** ภาพของกิจกรรม: แบนเนอร์ที่แอดมินใส่ ไม่มีก็ใช้ภาพตัวละครเด่น */
function EventArt({ event, lead, className, eager }: { event: EventRow; lead?: SiteCharacter; className?: string; eager?: boolean }) {
  if (event.banner_url) {
    return <img className={className} src={event.banner_url} alt="" loading={eager ? 'eager' : 'lazy'} style={{ objectPosition: event.image_position || undefined }} />
  }
  return lead ? <Art character={lead} className={className} eager={eager} whole={eager} /> : null
}

export function EventStage({ events, byId, posts, now, failed }: StageProps) {
  const [picked, setPicked] = useState('')
  const list = stageEvents(events, now)
  const event = list.find(e => e.id === picked) ?? list[0]
  if (!event) {
    return (
      <section className="lead1">
        <div className="wrap">
          <div className="now1">
            <h1 className="nm1">Project Duck</h1>
            <p className="left1">
              <strong>{failed ? 'โหลดกิจกรรมไม่สำเร็จ' : 'ตอนนี้ไม่มีกิจกรรม'}</strong>
              <span>{failed ? 'ลองรีเฟรชหน้านี้อีกครั้ง' : 'ดูข่าวล่าสุดได้จากโพสต์ทางการด้านล่าง'}</span>
            </p>
          </div>
        </div>
      </section>
    )
  }
  const leadOf = (e: EventRow) => castOf(e.featured_character_ids, byId)[0]
  const lead = leadOf(event)
  const title = splitTitle(event.title)
  const post = lead && posts.find(p => p.character_id === lead.id && p.summary.includes(title.main))
  return (
    <section className="lead1">
      <div className={`scene ${event.banner_url ? 'full' : 'wide'}`} key={event.id}>
        <EventArt event={event} lead={lead} className="bd" eager />
        <EventArt event={event} lead={lead} className="fg" eager />
      </div>
      <div className="wrap">
        <div className="now1">
          <p className="stamp">{PHASE_LABEL[eventPhase(event, now)]}</p>
          <h1 className="nm1">{title.main}</h1>
          <p className="left1">
            <strong>{eventLeft(event, now)}</strong>
            <span>{[title.sub, eventSpan(event)].filter(Boolean).join(', ')}</span>
          </p>
          {event.description && <p className="evd">{event.description.replace(/\s+[—–]\s+/g, ' ')}</p>}
          <div className="row">
            {lead && <Link className="btn main" to={`/characters/${lead.slug}`}>ดู {lead.name}<Icon name="right" /></Link>}
            {post && <a className="btn" href={postUrl(post.id)} target="_blank" rel="noopener noreferrer">โพสต์ทางการ</a>}
          </div>
        </div>
        {list.length > 1 && (
          <div className="rail" role="group" aria-label="กิจกรรมทั้งหมด">
            {list.map(e => (
              <button key={e.id} type="button" aria-pressed={e === event} onClick={() => setPicked(e.id)}>
                <span className="rail-pic"><EventArt event={e} lead={leadOf(e)} /></span>
                <span><strong>{splitTitle(e.title).main}</strong><span>{PHASE_LABEL[eventPhase(e, now)]}, {eventLeft(e, now)}</span></span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
