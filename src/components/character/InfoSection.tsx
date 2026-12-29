import { ChevronDown } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ALIGNMENT_ICON } from '../../lib/constants'
import { alignmentName, materialSteps, materialTotals, type MaterialStep } from '../../lib/characterFile'
import { formatDate } from '../../lib/utils'
import type { Character, CharacterSkin } from '../../types/models'
import { SkinsSection } from './SkinsSection'
import { ClassMark } from './parts'

const DETAIL_ROWS = [
  ['case_name', 'คดี'], ['ability', 'ความสามารถ'], ['birthplace', 'บ้านเกิด'], ['birthday', 'วันเกิด'], ['height', 'ส่วนสูง'],
] as const

function MaterialItem({ name, image, amount }: { name: string; image: string; amount: string }) {
  return <li data-long={amount.length > 6 || undefined}><img src={image} alt="" loading="lazy" /><span>{name}</span><b>{amount}</b></li>
}

function Materials({ steps }: { steps: readonly MaterialStep[] }) {
  const totals = materialTotals(steps)
  return (
    <section>
      <h2>วัสดุ</h2>
      <div className="cf-sheet">
        {totals && (
          <>
            <h3 className="cf-sheet-head">รวมทั้งหมด</h3>
            <ul className="cf-mats">{totals.map(m => <MaterialItem key={m.image_url} name={m.name} image={m.image_url} amount={m.total.toLocaleString('en-US')} />)}</ul>
          </>
        )}
        <details className="cf-fold" open={!totals}>
          <summary>แยกตามขั้น<ChevronDown size={20} aria-hidden="true" /></summary>
          <div className="cf-mat-steps">
            {steps.map((step, i) => (
              <div key={i}>
                <h4>{step.label}</h4>
                <ul>{step.items.map((m, j) => <MaterialItem key={j} name={m.name} image={m.image_url} amount={m.amount} />)}</ul>
              </div>
            ))}
          </div>
        </details>
      </div>
    </section>
  )
}

export function InfoSection({ character, skins }: { character: Character; skins: readonly CharacterSkin[] }) {
  const details = (character.char_details ?? {}) as Record<string, string | undefined>
  const trivia = (character.trivia as string[] | null) ?? []
  const steps = materialSteps(character.materials)
  const icon = ALIGNMENT_ICON[character.faction]
  return (
    <>
      <section>
        <h2 id="cf-section" tabIndex={-1}>ประวัติ</h2>
        <dl className="cf-sheet cf-record">
          {DETAIL_ROWS.map(([key, label]) => details[key] && <div key={key}><dt>{label}</dt><dd>{details[key]}</dd></div>)}
          <div><dt>Alignment</dt><dd><span className="cf-class">{icon && <img src={icon} alt="" />}{alignmentName(character)}</span></dd></div>
          <div><dt>Tendency</dt><dd><ClassMark jobClass={character.job_class} /></dd></div>
          {character.release_date && (
            <div><dt>วันที่ออก</dt><dd>{formatDate(character.release_date, { year: 'numeric', month: 'long', day: 'numeric' })}</dd></div>
          )}
        </dl>
      </section>
      {trivia.length > 0 && (
        <section>
          <h2>เรื่องราว</h2>
          <div className="cf-sheet cf-trivia">
            {trivia.map((entry, i) => <div key={i} className="prose-ptn"><ReactMarkdown remarkPlugins={[remarkGfm]}>{entry}</ReactMarkdown></div>)}
          </div>
        </section>
      )}
      {steps.length > 0 && <Materials steps={steps} />}
      <SkinsSection character={character} skins={skins} />
    </>
  )
}
