import { Link } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { Face, Rank } from '../../components/site/cards'
import { FILE_STATS, statText, statValue } from '../../lib/characterFile'
import { JOB_CLASS_LABEL } from '../../lib/constants'
import { topStats, type RosterFilter, type SortKey } from '../../lib/rosterFilter'
import type { SiteCharacter } from '../../lib/siteRoster'

const COLUMNS: readonly { key: SortKey; label: string }[] = [{ key: 'name', label: 'ชื่อ' }, ...FILE_STATS]
const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const

export function RosterTable({ list, roster, filter, picked, onSort, onPick }: {
  list: readonly SiteCharacter[]
  roster: readonly SiteCharacter[]
  filter: RosterFilter
  picked: readonly string[]
  onSort: (sort: SortKey) => void
  onPick: (id: string) => void
}) {
  const top = topStats(roster)
  return (
    <div className="tb" tabIndex={0} role="region" aria-label="ตารางสเตตัส เลื่อนซ้ายขวาได้">
      <table>
        <caption className="sr-only">สเตตัสที่ Lv.90</caption>
        <thead>
          <tr>
            {COLUMNS.map(({ key, label }) => (
              <th key={key} className={key === 'name' ? 'name' : undefined} aria-sort={filter.sort === key ? ARIA_SORT[filter.dir] : 'none'}>
                <button type="button" onClick={() => onSort(key)}>{label}{filter.sort === key && <Icon name={filter.dir === 'asc' ? 'up' : 'down'} />}</button>
              </th>
            ))}
            <th className="plain-th">คลาส</th>
            <th className="plain-th">เทียบ</th>
          </tr>
        </thead>
        <tbody>
          {list.map(c => {
            const on = picked.includes(c.id)
            return (
              <tr key={c.id}>
                <td className="name"><Link to={`/characters/${c.slug}`}><Face character={c} /><Rank rank={c.rarity} /><span>{c.name}</span></Link></td>
                {FILE_STATS.map(({ key }) => (
                  <td key={key} className={filter.sort === key ? 'n on' : 'n'}>
                    {statText(c.stats, key, 'max') || 'ไม่มี'}
                    <span className="t"><i style={{ width: `${((statValue(c.stats, key, 'max') ?? 0) / top[key]) * 100}%` }} /></span>
                  </td>
                ))}
                <td className="nb">{JOB_CLASS_LABEL[c.job_class] ?? c.job_class}</td>
                <td><button type="button" className="pick" aria-pressed={on} aria-label={`เลือก ${c.name} มาเทียบ`} onClick={() => onPick(c.id)}><Icon name={on ? 'check' : 'plus'} /></button></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
