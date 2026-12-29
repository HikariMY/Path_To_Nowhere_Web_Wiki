import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { openQuickSearch } from '../components/search/openQuickSearch'
import { Icon } from '../components/shell/Icon'
import { Art, CharCard, ClassTag, Rank } from '../components/site/cards'
import { PageState } from '../components/site/PageState'
import { useLoaded } from '../hooks/useLoaded'
import { JOB_CLASS_LABEL, TENDENCY_ICON } from '../lib/constants'
import { eventPhase, openPools } from '../lib/eventBoard'
import type { SiteCharacter } from '../lib/siteRoster'
import { EventStage } from './home/EventStage'
import { loadHome, type HomeData } from './home/homeData'
import { CodesAndShortcuts, PostFeed } from './home/HomeSections'
import { PoolCard } from './home/PoolCard'

const LATEST = 7
const CLASS_ORDER = ['guard', 'fury', 'breaker', 'reticle', 'arcane', 'inclusion']
const CLOCK_STEP = 60_000

/** เวลาปัจจุบัน ขยับทุกนาทีให้ตัวนับถอยหลังตรงแม้เปิดหน้าค้างไว้ */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), CLOCK_STEP)
    return () => clearInterval(timer)
  }, [])
  return now
}

export function HomePage() {
  const { data, failed, retry } = useLoaded(loadHome)
  return data ? <Home data={data} /> : <PageState failed={failed} onRetry={retry} />
}

function Home({ data }: { data: HomeData }) {
  const now = useNow()
  const byId = useMemo(() => new Map(data.roster.map(c => [c.id, c])), [data.roster])
  const pools = openPools(data.events, now)
  // ตู้เปิดแล้ว = ตัวนั้นมาแล้ว ไม่ต้องอยู่ในกลุ่มที่ยังไม่มา
  const arrived = new Set(pools.filter(p => eventPhase(p, now) === 'live').flatMap(p => p.featured_character_ids ?? []))
  const coming = data.roster.filter(c => c.is_unreleased && !arrived.has(c.id))
  const latest = data.roster.filter(c => !c.is_unreleased).slice(0, LATEST)

  return (
    <div className="pd">
      <EventStage events={data.events} byId={byId} posts={data.posts} now={now} failed={data.eventsFailed} />
      <div className="wrap askw">
        <button type="button" className="ask" onClick={openQuickSearch}><Icon name="search" /><span>ค้นตัวละคร เซ็ต โหมด หรือแท็ก</span></button>
      </div>

      <section className="wrap sec1">
        <div className="head"><h2>กาชา</h2></div>
        {pools.length > 0
          ? <div className="pools">{pools.map(p => <PoolCard key={p.id} event={p} byId={byId} now={now} />)}</div>
          : <p className="soft">{data.eventsFailed ? 'โหลดข้อมูลตู้ไม่สำเร็จ' : 'ตอนนี้ไม่มีตู้ที่เปิดอยู่'}</p>}
      </section>

      <section className="wrap sec1">
        <div className="head"><h2>เลือกจากคลาส</h2><Link className="more" to="/characters">ทั้ง {data.roster.length} คน<Icon name="right" /></Link></div>
        <div className="cls6">
          {CLASS_ORDER.map(k => (
            <Link key={k} to={`/characters?class=${k}`}><img src={TENDENCY_ICON[k]} alt="" /><span>{JOB_CLASS_LABEL[k]}</span></Link>
          ))}
        </div>
      </section>

      <section className="wrap sec1">
        <div className="head"><h2>เข้าแฟ้มล่าสุด</h2></div>
        <div className="fresh">{latest.map((c, i) => (i === 0 ? <LeadCard key={c.id} character={c} /> : <CharCard key={c.id} character={c} />))}</div>
      </section>

      <section className="wrap sec1 two1">
        <div>
          <div className="head"><h2>ยังไม่มาใน Global</h2></div>
          {coming.length > 0
            ? <div className="unr">{coming.map(c => <CharCard key={c.id} character={c} note={c.is_limited ? 'Limited' : undefined} />)}</div>
            : <p className="soft">ตอนนี้มาครบทุกคนแล้ว</p>}
        </div>
        <PostFeed posts={data.posts} byId={byId} />
      </section>

      <CodesAndShortcuts data={data} />
    </div>
  )
}

function LeadCard({ character }: { character: SiteCharacter }) {
  return (
    <Link className="big1 cut" to={`/characters/${character.slug}`}>
      <Art character={character} whole />
      <span><Rank rank={character.rarity} /><strong className="nm1">{character.name}</strong><ClassTag jobClass={character.job_class} /></span>
    </Link>
  )
}
