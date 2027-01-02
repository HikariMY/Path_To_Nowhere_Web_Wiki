import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { Link } from 'react-router-dom'
import { Art } from '../../components/site/cards'
import { Icon } from '../../components/shell/Icon'
import { EVENT_TYPE_LABEL } from '../../lib/constants'
import { castOf, eventLeft, eventPhase, eventSpan, heroSlides, isPool, PHASE_LABEL, poolLeads, poolName, splitTitle } from '../../lib/eventBoard'
import { postUrl } from '../../lib/officialPosts'
import { artOf, type SiteCharacter } from '../../lib/siteRoster'
import { SEA_MAP } from '../modes/modeData'
import type { EventRow, OfficialPostRow } from '../../types/database.types'

interface StageProps {
  events: readonly EventRow[]
  byId: ReadonlyMap<string, SiteCharacter>
  posts: readonly OfficialPostRow[]
  now: number
  failed: boolean
}

/** ภาพของกิจกรรม: แบนเนอร์ที่แอดมินใส่ → ภาพตัวละครเด่น → แผนที่ในเกม สไลด์จึงไม่ว่าง */
function EventArt({ event, lead, className, eager }: { event: EventRow; lead?: SiteCharacter; className?: string; eager?: boolean }) {
  if (event.banner_url) {
    return <img className={className} src={event.banner_url} alt="" loading={eager ? 'eager' : 'lazy'} style={{ objectPosition: event.image_position || undefined }} />
  }
  if (lead && artOf(lead)) return <Art character={lead} className={className} eager={eager} whole={eager} />
  return <img className={className} src={SEA_MAP} alt="" loading={eager ? 'eager' : 'lazy'} />
}

const SWIPE = 48
/** เห็นสไลด์น้อยกว่าสัดส่วนนี้ = เลื่อนผ่านไปแล้ว */
const IN_VIEW = 0.4
/** ชื่อยาวกว่านี้ใช้ตัวอักษรเล็กลง ไม่ให้สไลด์สูงกว่าแผ่นอื่น */
const LONG_NAME = 26

const slideName = (e: EventRow) => (isPool(e) ? { main: poolName(e.title), sub: '' } : splitTitle(e.title))
const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** เลื่อนพ้นจอแล้วหยุดเดิน ไม่ให้เนื้อหาข้างล่างขยับตอนอ่าน */
function useInView() {
  const ref = useRef<HTMLElement>(null)
  const [inView, setInView] = useState(true)
  useEffect(() => {
    if (!ref.current) return
    const watcher = new IntersectionObserver(entries => setInView(entries[entries.length - 1].intersectionRatio >= IN_VIEW), { threshold: IN_VIEW })
    watcher.observe(ref.current)
    return () => watcher.disconnect()
  }, [])
  return { ref, inView }
}

function EmptyStage({ failed }: { failed: boolean }) {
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

function SlideText({ event, leads, posts, now }: { event: EventRow; leads: SiteCharacter[]; posts: readonly OfficialPostRow[]; now: number }) {
  const title = slideName(event)
  const post = posts.find(p => p.character_id === leads[0]?.id && p.summary.includes(title.main))
  const phase = PHASE_LABEL[eventPhase(event, now)]
  return (
    <div className="now1">
      <p className="stamp">{isPool(event) ? `${EVENT_TYPE_LABEL[event.event_type]} ${phase}` : phase}</p>
      <h1 className={`nm1${title.main.length > LONG_NAME ? ' long' : ''}`}>{title.main}</h1>
      <p className="left1">
        <strong>{eventLeft(event, now)}</strong>
        <span>{[title.sub, eventSpan(event)].filter(Boolean).join(', ')}</span>
      </p>
      {event.description && !isPool(event) && <p className="evd">{event.description.replace(/\s+[—–]\s+/g, ' ')}</p>}
      <div className="row">
        {leads.map((c, i) => (
          <Link key={c.id} className={`btn${i === 0 ? ' main' : ''}`} to={`/characters/${c.slug}`}>ดู {c.name}{i === 0 && <Icon name="right" />}</Link>
        ))}
        {post && <a className="btn" href={postUrl(post.id)} target="_blank" rel="noopener noreferrer">โพสต์ทางการ</a>}
      </div>
    </div>
  )
}

export function EventStage({ events, byId, posts, now, failed }: StageProps) {
  const leadIds = (pool: EventRow) => poolLeads(castOf(pool.featured_character_ids, byId)).map(c => c.id)
  const list = heroSlides(events, now, leadIds)
  return list.length > 0 ? <Slides list={list} byId={byId} posts={posts} now={now} /> : <EmptyStage failed={failed} />
}

/** สไลด์เลื่อนเอง: แถบเวลาใต้ภาพย่อเป็นตัวจับเวลา เต็มเมื่อไรขึ้นแผ่นถัดไป · ชี้เมาส์ค้างหรือโฟกัสปุ่ม = พัก · กดภาพย่อ = หยุดที่แผ่นนั้น */
function Slides({ list, byId, posts, now }: Omit<StageProps, 'events' | 'failed'> & { list: EventRow[] }) {
  const [shown, setShown] = useState({ id: '', from: '' })
  const [auto, setAuto] = useState(() => !prefersStill())
  const { ref, inView } = useInView()
  const touch = useRef<{ x: number; y: number } | null>(null)

  const at = Math.max(0, list.findIndex(e => e.id === shown.id))
  const event = list[at]
  const go = (to: EventRow) => {
    // กดแผ่นเดิมก็จำไว้ ไม่ให้กระโดดตอนลำดับเปลี่ยน
    setShown(s => (to.id === event.id ? { ...s, id: to.id } : { id: to.id, from: event.id }))
  }
  const step = (by: number) => go(list[(at + by + list.length) % list.length])
  const pick = (e: EventRow) => {
    setAuto(e.id === event.id && !auto)
    go(e)
  }
  const swipe = (e: TouchEvent) => {
    const from = touch.current
    touch.current = null
    if (!from) return
    const dx = e.changedTouches[0].clientX - from.x
    const dy = e.changedTouches[0].clientY - from.y
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1)
  }

  const leadsOf = (e: EventRow) => {
    const cast = castOf(e.featured_character_ids, byId)
    return isPool(e) ? poolLeads(cast) : cast.slice(0, 1)
  }
  // แผ่นก่อนหน้าอยู่ข้างใต้ให้ภาพจางทับกัน แผ่นถัดไปโหลดรอไว้แบบมองไม่เห็น
  const next = list[(at + 1) % list.length]
  const layers = list.filter(e => e === event || e === next || e.id === shown.from)
  const layerClass = (e: EventRow) => (e === event ? ' on' : e.id === shown.from ? ' was' : ' off')

  return (
    <section
      ref={ref}
      className="lead1"
      aria-label="กิจกรรมตอนนี้"
      onTouchStart={e => { touch.current = e.touches.length > 1 ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY } }}
      onTouchEnd={swipe}
    >
      {layers.map(e => (
        <div className={`scene ${e.banner_url ? 'full' : leadsOf(e).slice(0, 1).some(artOf) ? 'wide' : 'bare'}${layerClass(e)}`} key={e.id}>
          <EventArt event={e} lead={leadsOf(e)[0]} className="bd" eager />
          <EventArt event={e} lead={leadsOf(e)[0]} className="fg" eager />
        </div>
      ))}
      <div className="wrap">
        <SlideText key={event.id} event={event} leads={leadsOf(event)} posts={posts} now={now} />
        {list.length > 1 && (
          <div className="rail" role="group" aria-label="เลือกกิจกรรม">
            {list.map(e => (
              <button key={e.id} type="button" aria-pressed={e === event} title={e === event ? (auto ? 'กดเพื่อหยุดเลื่อน' : 'กดเพื่อเลื่อนต่อ') : undefined} onClick={() => pick(e)}>
                <span className="rail-pic"><EventArt event={e} lead={leadsOf(e)[0]} /></span>
                <span className="rail-tx"><strong>{slideName(e).main}</strong><span>{PHASE_LABEL[eventPhase(e, now)]}, {eventLeft(e, now)}</span></span>
                {e === event && auto && <i className={`tick${inView ? '' : ' held'}`} onAnimationEnd={() => step(1)} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
