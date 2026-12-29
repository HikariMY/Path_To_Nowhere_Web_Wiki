import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { PageState } from '../../components/site/PageState'
import { useLoaded } from '../../hooks/useLoaded'
import { KEEP_SCROLL } from '../../hooks/useScrollMemory'
import { EFFECT_KINDS, filterBrands, NO_FILTER, SOURCE_GROUPS, type BrandFilter, type BrandSort } from '../../lib/crimebrandList'
import { BrandFile } from './BrandFile'
import { loadBrands, type BrandCatalog } from './brandData'

const RANKS = ['S', 'A', 'B']
const SORTS: readonly [BrandSort, string][] = [['used', 'ใช้บ่อย'], ['latest', 'ล่าสุด'], ['name', 'ชื่อ']]
/** จอกว้างเห็นรายการกับแฟ้มคู่กัน — ตรงกับ .cbg ใน pages.css */
const SIDE_BY_SIDE = '(min-width: 1000px)'

export function CrimebrandsPage() {
  const { data, failed, retry } = useLoaded(loadBrands)
  return data ? <Browser catalog={data} /> : <PageState failed={failed} onRetry={retry} />
}

/** รายการกับแฟ้มอยู่หน้าเดียวกัน ตัวกรองจึงไม่หายตอนเปิดดูทีละชุด · มือถือเห็นทีละอย่าง */
function Browser({ catalog }: { catalog: BrandCatalog }) {
  const { slug } = useParams<{ slug: string }>()
  const [filter, setFilter] = useState<BrandFilter>(NO_FILTER)
  const list = useMemo(() => filterBrands(catalog.brands, filter), [catalog.brands, filter])
  const open = slug ? catalog.brands.find(b => b.slug === slug) : undefined
  const shown = slug ? open : list[0]
  const change = (patch: Partial<BrandFilter>) => setFilter(f => ({ ...f, ...patch }))

  return (
    <div className={`pd cbp${slug ? ' one' : ''}`}>
      <div className="wrap lead"><h1 className="pg">Crimebrands</h1></div>
      <Filters filter={filter} onChange={change} />
      <div className="wrap cbg">
        <div className="cbleft">
          <div className="res">
            <p role="status">{list.length} จาก {catalog.brands.length} ชุด</p>
            <div className="seg" role="group" aria-label="เรียงตาม">
              {SORTS.map(([key, label]) => <button key={key} type="button" aria-pressed={filter.sort === key} onClick={() => change({ sort: key })}>{label}</button>)}
            </div>
          </div>
          <ul className="cbl">
            {list.map(b => (
              <li key={b.id}>
                <Link
                  to={`/crimebrands/${b.slug}`}
                  aria-current={b === shown ? 'true' : undefined}
                  state={window.matchMedia(SIDE_BY_SIDE).matches ? KEEP_SCROLL : undefined}
                >
                  {b.icon_url ? <img className="ci" src={b.icon_url} alt="" loading="lazy" /> : <span className="ci" />}
                  <span><strong>{b.name}</strong><span className="tag two">{b.set_bonus || 'ไม่มีข้อมูลผลของเซ็ต'}</span></span>
                  <span className="use"><b className="num">{b.users.length}</b><span className="tag">ตัวที่ใช้</span></span>
                </Link>
              </li>
            ))}
            {list.length === 0 && (
              <li className="none">
                <p>ไม่พบ Crimebrand ที่ตรงกับตัวกรอง</p>
                <button type="button" className="btn" onClick={() => setFilter(f => ({ ...NO_FILTER, sort: f.sort }))}><Icon name="x" />ล้างตัวกรอง</button>
              </li>
            )}
          </ul>
        </div>
        {shown
          ? <BrandFile key={shown.id} brand={shown} byId={catalog.byId} />
          : slug && <article className="cbd none"><h2>ไม่พบ Crimebrand นี้</h2><Link className="btn" to="/crimebrands">ดูทั้งหมด</Link></article>}
      </div>
    </div>
  )
}

function Filters({ filter, onChange }: { filter: BrandFilter; onChange: (patch: Partial<BrandFilter>) => void }) {
  return (
    <div className="bar cbbar">
      <div className="wrap">
        <div className="l1">
          <label className="find">
            <Icon name="search" />
            <span className="sr-only">ค้นหา Crimebrand</span>
            <input type="search" placeholder="ชื่อ หรือผลของเซ็ต เช่น Weakspot" autoComplete="off" value={filter.q} onChange={e => onChange({ q: e.target.value })} />
          </label>
        </div>
        <div className="slide l2">
          <div className="seg" role="group" aria-label="แรงก์">
            {RANKS.map(r => <button key={r} type="button" aria-pressed={filter.rank === r} onClick={() => onChange({ rank: filter.rank === r ? '' : r })}>{r}</button>)}
          </div>
          {EFFECT_KINDS.map(k => (
            <button key={k} type="button" className="chip" aria-pressed={filter.kind === k} onClick={() => onChange({ kind: filter.kind === k ? '' : k })}>{k}</button>
          ))}
        </div>
        <div className="slide l2">
          {SOURCE_GROUPS.map(s => (
            <button key={s} type="button" className="chip" aria-pressed={filter.source === s} onClick={() => onChange({ source: filter.source === s ? '' : s })}>{s}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
