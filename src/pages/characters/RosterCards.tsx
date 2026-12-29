import { Link } from 'react-router-dom'
import { Art, BreakName, CharCard, ClassTag, Rank } from '../../components/site/cards'
import { statText } from '../../lib/characterFile'
import { isNewCharacter } from '../../lib/newBadge'
import { isStatSort, SORT_LABEL, type SortKey } from '../../lib/rosterFilter'
import type { SiteCharacter } from '../../lib/siteRoster'

function noteOf(c: SiteCharacter, sort: SortKey): string | undefined {
  if (isStatSort(sort)) return `${SORT_LABEL[sort]} ${statText(c.stats, sort, 'max') || 'ไม่มีข้อมูล'}`
  if (c.is_unreleased) return 'ยังไม่มา Global'
  if (isNewCharacter(c)) return 'ใหม่'
  if (c.is_limited) return 'Limited'
  return c.has_reforge ? 'Reforge' : undefined
}

const Grid = ({ list, sort, lead = false }: { list: readonly SiteCharacter[]; sort: SortKey; lead?: boolean }) => (
  <div className={lead ? 'grid big2' : 'grid'}>{list.map(c => <CharCard key={c.id} character={c} note={noteOf(c, sort)} />)}</div>
)

/** หน้าเปล่าไม่มีตัวกรอง: ตัวที่รอมา Global เป็นแผงสูงเปิดหน้า แล้วตามด้วยทุกคนที่มาแล้ว */
export function RosterCards({ list, total, sort }: { list: readonly SiteCharacter[]; total: number; sort: SortKey }) {
  const coming = list.filter(c => c.is_unreleased)
  if (sort !== 'latest' || list.length < total || coming.length === 0) return <Grid list={list} sort={sort} />
  const here = list.filter(c => !c.is_unreleased)
  return (
    <>
      <section>
        <h2>รอมา Global <span className="soft">{coming.length} คน</span></h2>
        <div className="fan">
          {coming.map(c => (
            <Link key={c.id} to={`/characters/${c.slug}`}>
              <Art character={c} whole />
              <span><Rank rank={c.rarity} /><strong className="nm1"><BreakName name={c.name} /></strong><ClassTag jobClass={c.job_class} /></span>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <h2>อยู่ใน Global แล้ว <span className="soft">{here.length} คน</span></h2>
        <Grid list={here} sort={sort} lead />
      </section>
    </>
  )
}
