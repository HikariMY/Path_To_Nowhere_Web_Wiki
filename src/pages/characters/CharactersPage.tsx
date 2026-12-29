import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FileDialog } from '../../components/character/FileDialog'
import { Icon } from '../../components/shell/Icon'
import { CharCard } from '../../components/site/cards'
import { PageState } from '../../components/site/PageState'
import { useToast } from '../../components/ui/Toast'
import { useLoaded } from '../../hooks/useLoaded'
import { FILE_STATS, statText, statValue } from '../../lib/characterFile'
import { clearFilter, filterRoster, MAX_COMPARE, naturalDir, readFilter, togglePick, topStats, writeFilter, type RosterFilter, type SortKey } from '../../lib/rosterFilter'
import { loadRoster, type SiteCharacter } from '../../lib/siteRoster'
import { RosterCards } from './RosterCards'
import { RosterFilters, SortAndView } from './RosterFilters'
import { RosterTable } from './RosterTable'

export function CharactersPage() {
  const { data, failed, retry } = useLoaded(loadRoster)
  return data ? <CharacterList roster={data} /> : <PageState failed={failed} onRetry={retry} />
}

function CharacterList({ roster }: { roster: readonly SiteCharacter[] }) {
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const [picked, setPicked] = useState<string[]>([])
  const [comparing, setComparing] = useState(false)
  const filter = useMemo(() => readFilter(params), [params])
  const list = useMemo(() => filterRoster(roster, filter), [roster, filter])

  const change = (patch: Partial<RosterFilter>) => setParams(writeFilter({ ...filter, ...patch }), { replace: true })
  const clear = () => setParams(writeFilter(clearFilter(filter)), { replace: true })
  // กดหัวตารางซ้ำ = กลับด้าน · ในมุมมองการ์ดกดซ้ำไม่มีผล
  const sortBy = (sort: SortKey) => change(
    filter.sort === sort && filter.view === 'table'
      ? { dir: filter.dir === 'asc' ? 'desc' : 'asc' }
      : { sort, dir: naturalDir(sort) },
  )
  const pick = (id: string) => {
    const next = togglePick(picked, id)
    if (next) setPicked(next)
    else toast(`เทียบได้ครั้งละ ${MAX_COMPARE} คน`, 'info')
  }
  const chosen = picked.flatMap(id => roster.find(c => c.id === id) ?? [])

  return (
    <div className="pd">
      <div className="wrap lead"><h1 className="pg">ตัวละคร</h1></div>
      <RosterFilters roster={roster} filter={filter} onChange={change} />
      <div className="wrap">
        <div className="res">
          <p role="status">{list.length === roster.length ? `ทั้งหมด ${list.length} คน` : `พบ ${list.length} จาก ${roster.length} คน`}</p>
          <SortAndView filter={filter} onSort={sortBy} onView={view => change({ view })} />
        </div>
        <div className="out">
          {list.length === 0 ? (
            <div className="none">
              <h2>ไม่พบตัวละคร</h2>
              <p className="soft">ลองลดตัวกรองหรือเช็กตัวสะกด</p>
              <button type="button" className="btn" onClick={clear}><Icon name="x" />ล้างตัวกรอง</button>
            </div>
          ) : filter.view === 'table'
            ? <RosterTable list={list} roster={roster} filter={filter} picked={picked} onSort={sortBy} onPick={pick} />
            : <RosterCards list={list} total={roster.length} sort={filter.sort} />}
        </div>
      </div>
      {chosen.length > 0 && (
        <div className="tray">
          <div className="wrap">
            <div className="slide">
              {chosen.map(c => <button key={c.id} type="button" className="chip" aria-label={`เอา ${c.name} ออก`} onClick={() => pick(c.id)}>{c.name}<Icon name="x" /></button>)}
            </div>
            <button type="button" className="btn main" disabled={chosen.length < 2} onClick={() => setComparing(true)}>
              {chosen.length < 2 ? 'เลือกอีก 1 คน' : `เทียบ ${chosen.length} คน`}
            </button>
          </div>
        </div>
      )}
      {comparing && <CompareDialog chosen={chosen} roster={roster} onClose={() => setComparing(false)} />}
    </div>
  )
}

function CompareDialog({ chosen, roster, onClose }: { chosen: readonly SiteCharacter[]; roster: readonly SiteCharacter[]; onClose: () => void }) {
  const top = topStats(roster)
  return (
    <FileDialog title="เทียบสเตตัส Lv.90" wide onClose={onClose}>
      <div className="cmh">{chosen.map(c => <CharCard key={c.id} character={c} />)}</div>
      <div className="cmp">
        {FILE_STATS.map(({ key, label }) => {
          const values = chosen.map(c => statValue(c.stats, key, 'max') ?? 0)
          const best = Math.max(...values)
          return (
            <div key={key}>
              <h3>{label}</h3>
              <ul>
                {chosen.map((c, i) => (
                  <li key={c.id} className={values[i] === best && best > 0 ? 'win' : undefined}>
                    <span>{c.name}</span>
                    <span className="t"><i style={{ width: `${(values[i] / top[key]) * 100}%` }} /></span>
                    <span className="num">{statText(c.stats, key, 'max') || 'ไม่มีข้อมูล'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      <p className="small soft cmn">ความยาวแถบเทียบกับค่าสูงสุดของตัวละครทั้งหมด</p>
    </FileDialog>
  )
}
