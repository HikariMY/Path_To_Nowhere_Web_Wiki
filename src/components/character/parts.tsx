import { JOB_CLASS_LABEL, TENDENCY_ICON } from '../../lib/constants'
import type { RosterCharacter } from '../../lib/characterFile'
import { rangeCellSize } from '../../lib/skillRange'
import { tagKind, type TagKind } from '../../lib/tagHue'
import type { SkillRange } from '../../types/models'

export const RankMark = ({ rank }: { rank: string }) => <b className="cf-rank" data-rank={rank}>{rank}</b>

export function ClassMark({ jobClass }: { jobClass: string }) {
  return (
    <span className="cf-class">
      {TENDENCY_ICON[jobClass] && <img src={TENDENCY_ICON[jobClass]} alt="" />}
      {JOB_CLASS_LABEL[jobClass] ?? jobClass}
    </span>
  )
}

const TAG_PATH: Record<TagKind, string> = {
  damage: 'M5 19 19 5M14 5h5v5M5 14l5 5',
  support: 'M12 5v14M5 12h14',
  control: 'M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M7 17 17 7',
  effect: 'M12 4 20 12 12 20 4 12z',
}

export function TagIcon({ tag }: { tag: string }) {
  return (
    <svg className="cf-tag-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={TAG_PATH[tagKind(tag)]} /></svg>
  )
}

/** ภาพที่ครอปตามตำแหน่งที่แอดมินตั้งไว้ ใช้กับกรอบเล็ก */
export function Portrait({ character, className }: {
  character: Pick<RosterCharacter, 'portrait_url' | 'portrait_pos' | 'portrait_zoom'>
  className?: string
}) {
  const at = character.portrait_pos || '50% 20%'
  return (
    <span className={`cf-crop ${className ?? ''}`}>
      {character.portrait_url && (
        <img
          src={character.portrait_url}
          alt=""
          loading="lazy"
          style={{ objectPosition: at, transformOrigin: at, transform: `scale(${character.portrait_zoom ?? 1})` }}
        />
      )}
    </span>
  )
}

const CELL_LABEL = ['', 'in', 'self']

export function RangeGrid({ range }: { range: SkillRange }) {
  const size = `calc(${rangeCellSize(range.cols)} * .8)`
  return (
    <figure className="cf-range">
      <div role="img" aria-label={`ระยะ ${range.cells.filter(c => c > 0).length} ช่อง`} style={{ gridTemplateColumns: `repeat(${range.cols}, ${size})`, gridAutoRows: size }}>
        {range.cells.map((cell, i) => <i key={i} data-cell={CELL_LABEL[cell] || undefined} />)}
      </div>
      <figcaption>ระยะ</figcaption>
    </figure>
  )
}
