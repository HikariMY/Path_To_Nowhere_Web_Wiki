import { useMemo, useState } from 'react'
import { Icon } from '../../components/shell/Icon'
import { TagChip } from '../../components/site/TagChip'
import { ALIGNMENT_LABEL, JOB_CLASS_LABEL, TENDENCY_ICON } from '../../lib/constants'
import { abilityTagsOf, SORT_LABEL, type RosterFilter, type SortKey } from '../../lib/rosterFilter'
import type { SiteCharacter } from '../../lib/siteRoster'

const RANKS = ['S', 'A', 'B', 'C']
const CLASSES = ['guard', 'fury', 'breaker', 'reticle', 'arcane', 'inclusion']
const CARD_SORTS: readonly SortKey[] = ['latest', 'name', 'attack', 'health']

const uniqueSorted = (values: readonly string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'en'))

export function RosterFilters({ roster, filter, onChange }: {
  roster: readonly SiteCharacter[]
  filter: RosterFilter
  onChange: (patch: Partial<RosterFilter>) => void
}) {
  const inPanel = (filter.alignment ? 1 : 0) + filter.tags.length
  const [open, setOpen] = useState(false)
  const options = useMemo(() => ({
    ranks: RANKS.filter(r => roster.some(c => c.rarity === r)),
    alignments: uniqueSorted(roster.map(c => c.faction)),
    tags: uniqueSorted(roster.flatMap(abilityTagsOf)),
  }), [roster])
  const flip = (current: string, value: string) => (current === value ? '' : value)
  const flipTag = (tag: string) =>
    (filter.tags.includes(tag) ? filter.tags.filter(t => t !== tag) : [...filter.tags, tag])

  return (
    <div className="bar">
      <div className="wrap">
        <div className="l1">
          <label className="find">
            <Icon name="search" />
            <span className="sr-only">ค้นหาชื่อหรือรหัส</span>
            <input type="search" placeholder="ค้นหาชื่อหรือรหัส" autoComplete="off" value={filter.q} onChange={e => onChange({ q: e.target.value })} />
          </label>
          <button type="button" className="chip" aria-expanded={open} aria-controls="roster-filters" onClick={() => setOpen(v => !v)}>
            <Icon name="filter" />{inPanel > 0 ? `ตัวกรอง ${inPanel}` : 'ตัวกรอง'}
          </button>
        </div>
        <div className="slide l2">
          <div className="seg" role="group" aria-label="แรงก์">
            {options.ranks.map(r => <button key={r} type="button" aria-pressed={filter.rank === r} onClick={() => onChange({ rank: flip(filter.rank, r) })}>{r}</button>)}
          </div>
          {CLASSES.map(k => (
            <button key={k} type="button" className="chip" aria-pressed={filter.jobClass === k} onClick={() => onChange({ jobClass: flip(filter.jobClass, k) })}>
              <img src={TENDENCY_ICON[k]} alt="" />{JOB_CLASS_LABEL[k]}
            </button>
          ))}
          <button type="button" className="chip" aria-pressed={filter.reforge} onClick={() => onChange({ reforge: !filter.reforge })}>มี Reforge</button>
        </div>
        <div className="panel" id="roster-filters" hidden={!open}>
          <h3>Alignment</h3>
          <div className="row">
            {options.alignments.map(f => (
              <button key={f} type="button" className="chip" aria-pressed={filter.alignment === f} onClick={() => onChange({ alignment: flip(filter.alignment, f) })}>
                {ALIGNMENT_LABEL[f] ?? f}
              </button>
            ))}
          </div>
          <h3>ความสามารถ (มีครบทุกข้อที่เลือก)</h3>
          <div className="row">
            {options.tags.map(t => <TagChip key={t} tag={t} pressed={filter.tags.includes(t)} onClick={() => onChange({ tags: flipTag(t) })} />)}
          </div>
        </div>
      </div>
    </div>
  )
}

export function SortAndView({ filter, onSort, onView }: {
  filter: RosterFilter
  onSort: (sort: SortKey) => void
  onView: (view: RosterFilter['view']) => void
}) {
  return (
    <div className="ctl">
      {filter.view === 'card' && (
        <div className="seg" role="group" aria-label="เรียงตาม">
          {CARD_SORTS.map(s => <button key={s} type="button" aria-pressed={filter.sort === s} onClick={() => onSort(s)}>{SORT_LABEL[s]}</button>)}
        </div>
      )}
      <div className="seg vw" role="group" aria-label="มุมมอง">
        <button type="button" aria-label="ดูแบบการ์ด" aria-pressed={filter.view === 'card'} onClick={() => onView('card')}><Icon name="grid" /><span>การ์ด</span></button>
        <button type="button" aria-label="ดูแบบตาราง" aria-pressed={filter.view === 'table'} onClick={() => onView('table')}><Icon name="table" /><span>ตาราง</span></button>
      </div>
    </div>
  )
}
