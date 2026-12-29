import { Link } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { PageState } from '../../components/site/PageState'
import { Sheet } from '../../components/site/Sheet'
import { useLoaded } from '../../hooks/useLoaded'
import type { GameModeRow } from '../../types'
import { loadModes, modeState, plain, screenOf, SEA_MAP, SEA_PINS } from './modeData'

/** หน้ารวมไกด์โหมด — แผนที่ DisSea ในเกมเป็นเมนู */
export function ModesPage() {
  const { data, failed, retry } = useLoaded(loadModes)
  if (!data) return <PageState failed={failed} onRetry={retry} />
  const sea = data.modes.filter(m => m.slug in SEA_PINS)
  const later = data.modes.filter(m => !m.in_global && !sea.includes(m))
  const rest = data.modes.filter(m => m.in_global && !sea.includes(m))
  return (
    <div className="pd">
      <section className="top3">
        <div className="scene"><img className="bd" src={SEA_MAP} alt="" /></div>
        <div className="wrap">
          <h1 className="pg">ไกด์โหมด</h1>
          <div className="sea">
            <div className="col">
              <nav className="map cut" aria-label="แผนที่ DisSea">
                <img src={SEA_MAP} alt="แผนที่ DisSea ในเกม" />
                {sea.map(m => {
                  const [left, top] = SEA_PINS[m.slug]
                  return <Link key={m.id} to={`/modes/${m.slug}`} style={{ left: `${left}%`, top: `${top}%` }}>{m.name}</Link>
                })}
              </nav>
              {rest.length > 0 && <Sheet title="โหมดอื่น" className="o3"><ModeList modes={rest} /></Sheet>}
            </div>
            <div className="col">
              {sea.length > 0 && <Sheet title="โหมดใน DisSea" className="o2"><ModeList modes={sea} /></Sheet>}
              {later.length > 0 && <Sheet title="ยังไม่พบใน Global" className="o4"><ModeList modes={later} /></Sheet>}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function ModeList({ modes }: { modes: readonly GameModeRow[] }) {
  const pictured = modes.some(m => screenOf(m.slug))
  return (
    <ul className={pictured ? 'ml2' : 'ml2 plain'}>
      {modes.map(m => {
        const screen = screenOf(m.slug)
        const state = modeState(m)
        return (
          <li key={m.id}>
            <Link to={`/modes/${m.slug}`}>
              {screen ? <img src={screen} alt="" loading="lazy" /> : <i><Icon name="book" /></i>}
              <span>
                <strong>{m.name}</strong>
                <span className="tag two">{plain(m.summary || m.tag)}</span>
                {state && <span className="tag st2">{state}</span>}
              </span>
              <Icon name="right" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
