import type { ShackleBreak } from '../../types/models'
import { RichText } from './RichText'

export function ShacklesSection({ shackles, onTerm }: {
  shackles: readonly ShackleBreak[]
  onTerm: (term: string) => (() => void) | null
}) {
  return (
    <section>
      <h2 id="cf-section" tabIndex={-1}>Shackles</h2>
      {shackles.length === 0 ? <p className="cf-sheet cf-pad cf-soft">ยังไม่มีข้อมูล Shackles</p> : (
        <ol className="cf-sheet cf-shackles">
          {shackles.map(s => (
            <li key={s.stage}>
              <b>{s.stage}</b>
              {s.icon_url && <img src={s.icon_url} alt="" />}
              <div>
                <h3>{s.name || `Shackle ${s.stage}`}{s.cost > 1 && <small className="cf-soft"> ใช้ {s.cost} หิน</small>}</h3>
                <p className="cf-text"><RichText text={s.bonus_th || s.bonus} onTerm={onTerm} /></p>
                {s.bonus_th && s.bonus && s.bonus !== s.bonus_th && <p className="cf-soft cf-small">{s.bonus}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
