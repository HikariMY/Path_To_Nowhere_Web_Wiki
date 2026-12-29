import { useState, type CSSProperties } from 'react'
import { ChevronDown } from 'lucide-react'
import { MAX_SKILL_LEVEL, describeSkill, levelRows, levelText, skillKind, type SkillKind } from '../../lib/skillText'
import { skillRanges } from '../../lib/skillRange'
import { overviewPlace, placeKey, skillPlace } from '../../lib/terms'
import type { CharacterSkill } from '../../types/models'
import { InlineText, RichText } from './RichText'
import { RangeGrid } from './parts'

const KIND_LABEL: Record<SkillKind, string> = { normal: 'โจมตีปกติ', ultimate: 'อัลติเมท', passive: 'สกิลติดตัว' }

function LevelValue({ text }: { text: string }) {
  const rows = levelRows(text)
  if (rows.length === 0) return <>{text.replace(/[[\]]/g, '')}</>
  return <>{rows.map((r, i) => <span key={i} className="cf-level-row"><span>{r.name}</span><b>{r.value}</b></span>)}</>
}

function SkillCard({ skill, level }: { skill: CharacterSkill; level: number }) {
  const { sections, unscaled } = describeSkill(skill, level)
  const kind = skillKind(skill.tags)
  const ranges = skillRanges(skill)
  const value = levelText(skill.levels, level)
  const levels = (skill.levels ?? []).map((text, i) => ({ level: i + 1, text })).filter(l => l.text?.trim())
  return (
    <article className="cf-sheet cf-skill" data-kind={kind}>
      <div className="cf-skill-head">
        {skill.icon_url && <img src={skill.icon_url} alt="" />}
        <div>
          <h3>{skill.name}</h3>
          <p>{[KIND_LABEL[kind], ...(skill.tags ?? []).slice(1)].join(', ')}</p>
        </div>
      </div>
      <div className="cf-skill-body">
        <div>
          {value && <p className="cf-level"><LevelValue text={value} /></p>}
          {sections.map((s, i) => (s.kind === 'text'
            ? <p key={i} className="cf-text"><InlineText parts={s.body} from={placeKey(skillPlace(skill))} /></p>
            : (
              <details key={i} className="cf-effect" open={s.scaled}>
                <summary><span>{s.name}{s.note && <small>{s.note}</small>}</span><ChevronDown size={20} aria-hidden="true" /></summary>
                <p className="cf-text"><InlineText parts={s.body} from={placeKey(skillPlace(skill))} /></p>
              </details>
            )))}
          {unscaled && <p className="cf-soft cf-small">ตัวเลขในคำอธิบายเป็นค่าที่ Lv.{MAX_SKILL_LEVEL}</p>}
          {levels.length > 1 && (
            <details className="cf-levels">
              <summary>ดูค่าทุกเลเวล<ChevronDown size={18} aria-hidden="true" /></summary>
              <dl>{levels.map(l => <div key={l.level}><dt>Lv.{l.level}</dt><dd>{l.text}</dd></div>)}</dl>
            </details>
          )}
        </div>
        {ranges.length > 0 && <div className="cf-ranges">{ranges.map((r, i) => <RangeGrid key={i} range={r} />)}</div>}
      </div>
    </article>
  )
}

export function SkillsSection({ skills, overview }: {
  skills: readonly CharacterSkill[]
  overview: readonly { title: string; content: string }[]
}) {
  const [level, setLevel] = useState(MAX_SKILL_LEVEL)
  const notes = overview.filter(o => o.content)
  return (
    <section>
      <div className="cf-slider">
        <h2 id="cf-section" tabIndex={-1}>สกิล</h2>
        {skills.length > 0 && (
          <>
            <output htmlFor="cf-level">Lv.{level}</output>
            <input
              id="cf-level"
              type="range"
              min={1}
              max={MAX_SKILL_LEVEL}
              value={level}
              aria-label="เลเวลของทุกสกิล"
              style={{ '--p': `${((level - 1) / (MAX_SKILL_LEVEL - 1)) * 100}%` } as CSSProperties}
              onChange={e => setLevel(Number(e.target.value))}
            />
          </>
        )}
      </div>
      <div className="cf-skills">
        {skills.map((s, i) => <SkillCard key={s.id ?? i} skill={s} level={level} />)}
        {skills.length === 0 && <p className="cf-sheet cf-pad cf-soft">ยังไม่มีข้อมูลสกิล</p>}
      </div>
      {notes.length > 0 && (
        <div className="cf-sheet cf-notes">
          {notes.map((o, i) => (
            <details key={i} className="cf-fold">
              <summary>{o.title}<ChevronDown size={20} aria-hidden="true" /></summary>
              <p className="cf-text"><RichText text={o.content} from={placeKey(overviewPlace(o.title))} /></p>
            </details>
          ))}
        </div>
      )}
    </section>
  )
}
