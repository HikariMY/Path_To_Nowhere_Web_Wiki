import { Link, useParams } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { PageState } from '../../components/site/PageState'
import { Sheet } from '../../components/site/Sheet'
import { useLoaded } from '../../hooks/useLoaded'
import { readPoints, type CnPoint } from '../../lib/cnGuides'
import { fullDate } from '../../lib/eventBoard'
import { hasCnInfo, readShots, readStages, readStrings, seasonState, type ModeStage } from '../../lib/gameModes'
import { safeHttpUrl } from '../../lib/tierList'
import type { GameModeRow, GameModeSourceRow } from '../../types'
import { loadModes, modeState, plain, screenOf, SEA_MAP } from './modeData'

export function ModeDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const { data, failed, retry } = useLoaded(loadModes)
  if (!data) return <PageState failed={failed} onRetry={retry} />
  const mode = data.modes.find(m => m.slug === slug)
  if (!mode) {
    return <div className="pd"><div className="wrap none"><h1>ไม่พบโหมดนี้</h1><Link className="btn" to="/modes">ดูไกด์ทั้งหมด</Link></div></div>
  }
  return <ModeFile mode={mode} sources={data.sources.filter(s => s.mode_id === mode.id)} others={data.modes.filter(m => m !== mode)} />
}

function ModeFile({ mode, sources, others }: { mode: GameModeRow; sources: readonly GameModeSourceRow[]; others: readonly GameModeRow[] }) {
  const screen = screenOf(mode.slug)
  const rules = readPoints(mode.global_rules)
  const stages = readStages(mode.stages)
  const shots = readShots(mode.shots)
  const tips = readStrings(mode.tips)
  const steps = (mode.path ?? '').split('→').map(p => p.trim()).filter(Boolean)
  return (
    <article className="pd">
      <section className="top3">
        <div className="scene"><img className="bd" src={screen ?? SEA_MAP} alt="" /></div>
        <div className={screen ? 'wrap mhp' : 'wrap'}>
          <div>
            <Link className="more" to="/modes"><Icon name="left" />ไกด์โหมด</Link>
            <h1 className="nm1 md1">{mode.name}</h1>
            <p className="tagline">{[plain(mode.tag), modeState(mode)].filter(Boolean).join(', ')}</p>
            <p className="intro">{plain(mode.summary)}</p>
            {steps.length > 0 && <ol className="path" aria-label="ทางเข้าในเกม">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
          </div>
          {screen && <img className="shot" src={screen} alt={`หน้าจอ ${mode.name} ในเกม`} />}
        </div>
      </section>
      <div className="wrap mg">
        <div>
          {mode.in_global && rules.length > 0 && <Sheet title="กติกา"><div className="pad"><Rules rows={rules} /></div></Sheet>}
          {mode.in_global && stages.length > 0 && <Sheet title={mode.stages_title || 'ด่าน'}><div className="pad"><Stages stages={stages} /></div></Sheet>}
          {tips.length > 0 && <Sheet title="เคล็ดลับ"><Tips items={tips} /></Sheet>}
          {shots.length > 0 && (
            <Sheet title="ภาพจากในเกม">
              <div className="pad shots">
                {shots.map(s => (
                  <figure key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer"><img src={s.url} alt={s.caption || 'ภาพจากในเกม'} loading="lazy" /></a>
                    {s.caption && <figcaption className="small soft">{s.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </Sheet>
          )}
          {hasCnInfo(mode) && <ChinaInfo mode={mode} />}
        </div>
        <aside>
          {mode.in_global && mode.season_label && <Season mode={mode} />}
          <Sheet title="แหล่งอ้างอิง"><Sources mode={mode} sources={sources} /></Sheet>
          <Sheet title="โหมดอื่น">
            <ul className="oth pad">{others.map(o => <li key={o.id}><Link to={`/modes/${o.slug}`}>{o.name}</Link></li>)}</ul>
          </Sheet>
        </aside>
      </div>
    </article>
  )
}

function Rules({ rows }: { rows: readonly CnPoint[] }) {
  if (rows.length === 0) return null
  return <dl className="rules">{rows.map((r, i) => <div key={i}><dt>{r.title}</dt><dd>{plain(r.body)}</dd></div>)}</dl>
}

function Tips({ items }: { items: readonly string[] }) {
  return <ul className="tips pad">{items.map((t, i) => <li key={i}><Icon name="check" /><span>{plain(t)}</span></li>)}</ul>
}

const METRES = /^[\d,]+ m$/

/** ด่านที่บอกความลึกครบทุกชั้นวาดเป็นแถบ ที่เหลือเป็นรายการ */
function Stages({ stages }: { stages: readonly ModeStage[] }) {
  if (stages.every(s => METRES.test(s.body))) {
    const depths = stages.map(s => Number(s.body.replace(/\D/g, '')))
    const deepest = Math.max(1, ...depths)
    return (
      <ol className="depth">
        {stages.map((s, i) => (
          <li key={i}><strong>{s.title}</strong><span className="t"><i style={{ width: `${(depths[i] / deepest) * 100}%` }} /></span><span className="num">{s.body}</span></li>
        ))}
      </ol>
    )
  }
  if (stages.every(s => s.body)) return <Rules rows={stages} />
  return <ul className="row">{stages.map((s, i) => <li key={i} className="pill">{[s.title, plain(s.body)].filter(Boolean).join(': ')}</li>)}</ul>
}

function ChinaInfo({ mode }: { mode: GameModeRow }) {
  const tips = readStrings(mode.cn_tips)
  return (
    <Sheet title={mode.in_global ? 'ดูล่วงหน้าจากเซิร์ฟจีน' : 'ข้อมูลจากเซิร์ฟจีน'}>
      <div className="pad">
        <p className="soft">{mode.in_global ? 'ระบบและตัวเลขอาจไม่ตรงกับ Global ในตอนนี้' : 'ยังไม่พบโหมดนี้ในเซิร์ฟ Global'}</p>
        {mode.cn_note && <p>{plain(mode.cn_note)}</p>}
        <Rules rows={readPoints(mode.cn_rules)} />
        {mode.cn_season_label && <h3 className="h">{mode.cn_season_label}</h3>}
        {mode.cn_season_effect && <p>{plain(mode.cn_season_effect)}</p>}
        <Rules rows={readPoints(mode.cn_buffs)} />
      </div>
      {tips.length > 0 && <Tips items={tips} />}
    </Sheet>
  )
}

function Season({ mode }: { mode: GameModeRow }) {
  const ended = seasonState(mode.season_ends).state === 'ended'
  const bosses = readStrings(mode.season_bosses)
  return (
    <Sheet title={ended ? 'รอบล่าสุด จบแล้ว' : 'รอบปัจจุบัน'} className="round1">
      <div className="pad">
        <strong className="num rn">{mode.season_label}</strong>
        {mode.season_trait && <p>Trait: {mode.season_trait}</p>}
        {mode.season_ends && <p>{ended ? 'จบเมื่อ' : 'ถึง'} {fullDate(Date.parse(mode.season_ends))}</p>}
        {bosses.length > 0 && <><h3 className="h">Boss</h3><ul>{bosses.map((b, i) => <li key={i}>{b}</li>)}</ul></>}
      </div>
    </Sheet>
  )
}

function Sources({ mode, sources }: { mode: GameModeRow; sources: readonly GameModeSourceRow[] }) {
  const linked = sources.flatMap(s => { const url = safeHttpUrl(s.url); return url ? [{ ...s, url }] : [] })
  if (linked.length === 0) {
    return <div className="pad"><p className="soft">{mode.in_global ? 'ทีมงานเช็กจากในเกมเซิร์ฟ Global' : 'ยังไม่มีแหล่งอ้างอิง'}</p></div>
  }
  return (
    <div className="pad">
      {linked.map(s => (
        <a key={s.id} className="src" href={s.url} target="_blank" rel="noopener noreferrer">
          {s.title}<span className="tag">โดย {s.author}, เช็กเมื่อ {fullDate(Date.parse(s.checked_at))}</span>
        </a>
      ))}
      <p className="small soft">ทีมงานสรุปจากต้นฉบับ ไม่ใช่คำแปลทั้งบท</p>
    </div>
  )
}
