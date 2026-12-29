import { useEffect, useRef } from 'react'
import { EX_SLOT_STAGE, REFORGE_SLOTS, REFORGE_STAGES } from '../../lib/reforge'
import type { ReforgeData, ReforgeNode, ReforgeSlotId } from '../../types/models'
import { ReforgeNodeButton } from './ReforgeNodeButton'
import { STAGGER_MS, enter, release, strike, wave } from './reforgeMotion'
import { ROMAN, nodeName } from './reforgeStyle'

export type ReforgeSelection =
  | { kind: 'node'; id: string }
  | { kind: 'stage'; stage: number }
  | { kind: 'ex' }
  | null

interface TreeProps {
  data: ReforgeData
  activeIds: readonly string[]
  selection: ReforgeSelection
  onSelect: (s: ReforgeSelection) => void
  /** ช่อง EX (Stage 3 ล่างขวา) — ไม่ส่งมา = เว้นช่องว่าง */
  ex?: { active: boolean; iconUrl?: string }
  /** สกิลของตัวละคร — โหนดที่ชื่อตรงกันใช้ไอคอนสกิลนั้น */
  skills?: readonly { name: string; icon_url?: string }[]
}

type Row = 'top' | 'bot'

/**
 * ต้นไม้ Reforge ตามผังในเกม: 4 ขั้นเรียงบนเส้นเดียว แถวบนและล่าง ช่องสเตตัสอยู่ซ้าย ช่องพิเศษอยู่ขวา
 * จอแคบเลื่อนซ้ายขวาในกรอบของตัวเอง ไม่ดันหน้าเว็บให้กว้าง
 */
export function ReforgeTree({ data, activeIds, selection, onSelect, ex, skills = [] }: TreeProps) {
  const tree = useRef<HTMLDivElement>(null)
  const shown = useRef({ ids: activeIds, ex: !!ex?.active })
  const active = new Set(activeIds)
  const exOn = !!ex?.active

  useEffect(() => { if (tree.current) enter(tree.current) }, [])

  // เทียบกับรอบก่อน แล้วเล่นเฉพาะโหนดที่เพิ่งเปลี่ยน
  useEffect(() => {
    const root = tree.current
    const before = shown.current
    shown.current = { ids: activeIds, ex: exOn }
    if (!root) return
    let turn = 0
    root.querySelectorAll('[data-node]').forEach(el => {
      const id = el.getAttribute('data-node') ?? ''
      const on = activeIds.includes(id)
      if (on === before.ids.includes(id)) return
      if (on) strike(root, el, turn++ * STAGGER_MS)
      else release(el)
    })
    const exNode = root.querySelector('[data-ex]')
    if (exNode && exOn !== before.ex) {
      if (exOn) strike(root, exNode)
      else release(exNode)
    }
  }, [activeIds, exOn])

  const nodesIn = (id: string) => data.nodes.filter(n => n.slot === (id as ReforgeSlotId))
  const anyOn = (nodes: readonly ReforgeNode[]) => nodes.some(n => active.has(n.id))
  const iconFor = (n: ReforgeNode) => skills.find(s => s.name === nodeName(n))?.icon_url

  const cell = (stage: number, row: Row, side: 'a' | 'b') => {
    const nodes = nodesIn(`s${stage}-${row}-${side}`)
    const isEx = stage === EX_SLOT_STAGE && row === 'bot' && side === 'b' && ex !== undefined
    const lit = side === 'b' && anyOn(nodesIn(`s${stage}-${row}-a`)) && (isEx ? exOn : anyOn(nodes))
    return (
      <div
        className="rf-slot"
        data-side={side}
        data-empty={(nodes.length === 0 && !isEx) || undefined}
        data-lit={lit || undefined}
        {...(nodes.length > 1 ? { role: 'group', 'aria-label': 'เลือกได้ 1 จาก 2' } : {})}
      >
        {nodes.map((n, i) => (
          <div key={n.id} className="rf-choice">
            {i > 0 && <span className="rf-or">หรือ</span>}
            <ReforgeNodeButton
              node={n}
              active={active.has(n.id)}
              selected={selection?.kind === 'node' && selection.id === n.id}
              skillIcon={iconFor(n)}
              onSelect={() => onSelect({ kind: 'node', id: n.id })}
            />
          </div>
        ))}
        {isEx && (
          <button
            type="button"
            className="rf-node rf-ex"
            data-ex=""
            data-selected={selection?.kind === 'ex' || undefined}
            aria-pressed={exOn}
            onClick={() => onSelect({ kind: 'ex' })}
          >
            <span className="rf-disc">
              {ex.iconUrl ? <img src={ex.iconUrl} alt="" /> : <span className="rf-initial">EX</span>}
              <span className="rf-cost"><span className="sr-only">COST </span>0</span>
            </span>
            <span className="rf-label">Overlimit Anchor</span>
          </button>
        )}
      </div>
    )
  }

  const complete = (stage: number) => REFORGE_SLOTS.filter(s => s.stage === stage).every(s => {
    const nodes = nodesIn(s.id)
    return nodes.length === 0 || anyOn(nodes)
  })

  return (
    <div ref={tree} className="rf rf-tree" tabIndex={0} role="group" aria-label="ต้นไม้ Reforge">
      {REFORGE_STAGES.map(stage => (
        <div key={stage} className="rf-stage" data-full={complete(stage) || undefined} role="group" aria-label={`ขั้น ${ROMAN[stage - 1]}`}>
          <div className="rf-row rf-top">{cell(stage, 'top', 'a')}{cell(stage, 'top', 'b')}</div>
          <button
            type="button"
            className="rf-mark"
            data-selected={(selection?.kind === 'stage' && selection.stage === stage) || undefined}
            aria-label={`ขั้น ${ROMAN[stage - 1]} ดูวัสดุและโบนัส`}
            onClick={e => {
              onSelect({ kind: 'stage', stage })
              const box = e.currentTarget.closest('.rf-stage')
              if (tree.current && box) wave(tree.current, box)
            }}
          >
            <b>{ROMAN[stage - 1]}</b>
          </button>
          <div className="rf-row rf-bottom">{cell(stage, 'bot', 'a')}{cell(stage, 'bot', 'b')}</div>
        </div>
      ))}
    </div>
  )
}
