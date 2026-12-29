import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/shell/Icon'
import { Face } from '../components/site/cards'
import { PageState } from '../components/site/PageState'
import { TagMark } from '../components/site/TagChip'
import { useLoaded } from '../hooks/useLoaded'
import { cachedLoad } from '../lib/cachedLoad'
import { FILE_STATS, statValue, type StatKey } from '../lib/characterFile'
import { alignmentEntries, classEntries, searchTags, tagSections, type InfoRow } from '../lib/gameInfo'
import { abilityTagsOf, topStats } from '../lib/rosterFilter'
import { loadRoster, type SiteCharacter } from '../lib/siteRoster'
import { supabase } from '../lib/supabase'
import { tagStyle } from '../lib/tagHue'

const TABS = [['class', 'คลาส'], ['alignment', 'Alignment'], ['tags', 'แท็ก']] as const
type Tab = (typeof TABS)[number][0]
const LATEST_SHOWN = 6

interface PanelProps { rows: readonly InfoRow[]; roster: readonly SiteCharacter[] }

const loadInfo = cachedLoad(async (): Promise<InfoRow[]> => {
  const { data, error } = await supabase.from('game_info').select('category,key,data')
  if (error) throw error
  return data as unknown as InfoRow[]
})

export function GameInfoPage() {
  const info = useLoaded(loadInfo)
  const roster = useLoaded(loadRoster)
  const [params, setParams] = useSearchParams()
  const tab: Tab = TABS.find(([key]) => key === params.get('tab'))?.[0] ?? 'class'
  if (!info.data || !roster.data) {
    return <PageState failed={info.failed || roster.failed} onRetry={() => { info.retry(); roster.retry() }} />
  }
  const shared: PanelProps = { rows: info.data, roster: roster.data }
  return (
    <div className="pd">
      <div className="wrap lead">
        <h1 className="pg">ข้อมูลเกม</h1>
        <div className="seg" role="group" aria-label="หมวด">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setParams(key === 'class' ? {} : { tab: key }, { replace: true })}>{label}</button>
          ))}
        </div>
      </div>
      <div className="wrap ib">
        {tab === 'class' && <Classes {...shared} />}
        {tab === 'alignment' && <Alignments {...shared} />}
        {tab === 'tags' && <Tags {...shared} />}
      </div>
    </div>
  )
}

const oneBreak = (text: string) => text.replace(/\n\s*\n/g, '\n')

function average(list: readonly SiteCharacter[], key: StatKey): number | null {
  const values = list.map(c => statValue(c.stats, key, 'max')).filter(v => v !== null)
  return values.length > 0 ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length) : null
}

function Classes({ rows, roster }: PanelProps) {
  const top = topStats(roster)
  return (
    <>
      <ul className="cl2">
        {classEntries(rows).map(c => {
          const members = roster.filter(m => m.job_class === c.key)
          const best = members.filter(m => m.rarity === 'S')
          return (
            <li key={c.key} className="sheet">
              <header>
                {c.icon && <img src={c.icon} alt="" />}
                <h2>{c.label}</h2>
                <Link className="more" to={`/characters?class=${encodeURIComponent(c.key)}`}>ดู {members.length} คน<Icon name="right" /></Link>
              </header>
              <div className="pad">
                <p>{oneBreak(c.desc)}</p>
                <dl>
                  {FILE_STATS.map(s => {
                    const value = average(best, s.key)
                    return value !== null && (
                      <div key={s.key}><dt>{s.label}</dt><dd><span className="t"><i style={{ width: `${(value / top[s.key]) * 100}%` }} /></span><b className="num">{value}</b></dd></div>
                    )
                  })}
                </dl>
                <div className="fcs">
                  {members.filter(m => !m.is_unreleased).slice(0, LATEST_SHOWN).map(m => (
                    <Link key={m.id} to={`/characters/${m.slug}`} aria-label={m.name}><Face character={m} /></Link>
                  ))}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="soft small note">แถบสเตตัสคือค่าเฉลี่ย Lv.90 ของตัวแรงก์ S ในคลาสนั้น ภาพตัวละครคือตัวล่าสุดของคลาส</p>
    </>
  )
}

function Alignments({ rows, roster }: PanelProps) {
  return (
    <ul className="al2">
      {alignmentEntries(rows).map(a => (
        <li key={a.key} className="sheet">
          {a.icon ? <img src={a.icon} alt="" loading="lazy" /> : <span />}
          <div>
            <h2>{a.label}</h2>
            <p className="soft">{a.desc}</p>
            <Link className="more" to={`/characters?alignment=${encodeURIComponent(a.key)}`}>ดู {roster.filter(c => c.faction === a.key).length} คน<Icon name="right" /></Link>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Tags({ rows, roster }: PanelProps) {
  const [query, setQuery] = useState('')
  const all = useMemo(() => tagSections(rows), [rows])
  const sections = searchTags(all, query)
  return (
    <>
      <label className="find sm">
        <Icon name="search" />
        <span className="sr-only">ค้นหาแท็ก</span>
        <input type="search" placeholder="ค้นหาแท็กหรือความหมาย" autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      {sections.map(s => (
        <section key={s.label} className="sheet tg1">
          <header><h2>{s.label}</h2></header>
          <ul className="tgs">
            {s.tags.map(({ tag, desc }) => {
              const count = roster.filter(c => abilityTagsOf(c).includes(tag)).length
              return (
                <li key={tag}>
                  <strong className="tgt" style={tagStyle(tag)}><TagMark tag={tag} />{tag}</strong>
                  <span className="soft">{desc}</span>
                  {count > 0
                    ? <Link className="more" to={`/characters?tag=${encodeURIComponent(tag)}`}>{count} คน<Icon name="right" /></Link>
                    : <span className="small soft">ยังไม่มีใคร</span>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      {sections.length === 0 && <div className="none"><h2>ไม่พบแท็กนี้</h2></div>}
    </>
  )
}
