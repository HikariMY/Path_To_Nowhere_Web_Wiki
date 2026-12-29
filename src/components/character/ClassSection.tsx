import { Link } from 'react-router-dom'
import { JOB_CLASS_LABEL } from '../../lib/constants'
import { classmates, type RosterCharacter } from '../../lib/characterFile'
import type { Character } from '../../types/models'
import { Portrait, RankMark } from './parts'

export function ClassSection({ character, roster }: { character: Character; roster: readonly RosterCharacter[] }) {
  return (
    <section>
      <h2 id="cf-section" tabIndex={-1}>{JOB_CLASS_LABEL[character.job_class] ?? character.job_class} คนอื่น</h2>
      {classmates(roster, character).map(({ rank, list }) => (
        <div key={rank}>
          <h3 className="cf-rank-head"><RankMark rank={rank} /> <span className="cf-soft">{list.length} คน</span></h3>
          <div className="cf-cards">
            {list.map(c => (
              <Link key={c.id} to={`/characters/${c.slug}`} className="cf-card">
                <Portrait character={c} />
                <span>{c.is_unreleased && <small>ยังไม่มา Global</small>}{c.name}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
