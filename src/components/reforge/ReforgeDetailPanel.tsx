import { useState, type ReactNode } from 'react'
import { JOB_CLASS_LABEL } from '../../lib/constants'
import { COST_CAP, COST_LEAP_BONUS, STAGE_COST_CAPS, STAGE_ORBS, type ExAnchorOption } from '../../lib/reforge'
import type { ReforgeData, ReforgeStat } from '../../types/models'
import { RichText } from '../character/RichText'
import { nodePlace, placeKey } from '../../lib/terms'
import type { ReforgeSelection } from './ReforgeTree'
import { ROMAN, anchorLabel, formatStat, nodeTitle, statLabel } from './reforgeStyle'

interface PanelProps {
  data: ReforgeData
  activeIds: readonly string[]
  selection: ReforgeSelection
  onSelect: (s: ReforgeSelection) => void
  onToggle: (nodeId: string) => void
  exOptions: ExAnchorOption[]
  exId: string | null
  onPickEx: (characterId: string | null) => void
}

/** แผงอ่านรายละเอียดของสิ่งที่เลือกในต้นไม้ */
export function ReforgeDetailPanel(props: PanelProps) {
  const { selection, data } = props
  const node = selection?.kind === 'node' ? data.nodes.find(n => n.id === selection.id) : undefined
  return (
    <div className="rf-panel" role="region" aria-label="รายละเอียดที่เลือก" aria-live="polite">
      {/* key เปลี่ยน = เล่นแอนิเมชันเปิดแผงใหม่ */}
      <div key={JSON.stringify(selection)} className="rf-panel-in">
        {node ? <NodeDetail {...props} node={node} />
          : selection?.kind === 'stage' ? <StageDetail data={data} stage={selection.stage} />
            : selection?.kind === 'ex' ? <ExPicker {...props} />
              : <p className="cf-soft">แตะโหนดในต้นไม้เพื่อเปิดและอ่านผล แตะเลขขั้นเพื่อดูวัสดุและโบนัส</p>}
      </div>
    </div>
  )
}

function Rows({ rows }: { rows: readonly { name: string; value: ReactNode }[] }) {
  return (
    <dl className="rf-rows">
      {rows.map((r, i) => <div key={i}><dt>{r.name}</dt><dd>{r.value}</dd></div>)}
    </dl>
  )
}

const statRows = (stats: readonly ReforgeStat[]) => stats.map(s => ({ name: statLabel(s.label), value: formatStat(s) }))

function NodeDetail({ data, activeIds, onSelect, onToggle, node }: PanelProps & { node: ReforgeData['nodes'][number] }) {
  const active = activeIds.includes(node.id)
  const rival = data.nodes.find(n => n.slot === node.slot && n.id !== node.id)
  const stats = node.stats ?? []
  return (
    <>
      <div className="rf-head">
        <h3>{nodeTitle(node)}</h3>
        <p><b>{node.cost}</b> COST</p>
      </div>
      {stats.length > 0
        ? <Rows rows={statRows(stats)} />
        : <p className="rf-text"><RichText text={node.description_th || node.description || 'ยังไม่มีคำอธิบาย'} from={placeKey(nodePlace(node))} /></p>}
      {rival && (
        <p className="cf-soft">
          เลือกได้อย่างเดียวระหว่างโหนดนี้กับ{' '}
          <button type="button" className="cf-term" onClick={() => onSelect({ kind: 'node', id: rival.id })}>{nodeTitle(rival)}</button>
        </p>
      )}
      <button type="button" className={active ? 'cf-btn' : 'cf-btn cf-btn-main'} onClick={() => onToggle(node.id)}>
        {active ? 'ปิดโหนดนี้' : 'เปิดโหนดนี้'}
      </button>
    </>
  )
}

function StageDetail({ data, stage }: { data: ReforgeData; stage: number }) {
  const info = data.stages.find(s => s.stage === stage)
  const intensify = info?.intensify ?? []
  const materials = info?.materials ?? []
  return (
    <>
      <h3 className="rf-roman">ขั้น {ROMAN[stage - 1]}</h3>
      <p className="cf-soft">ลิมิต COST เมื่อปลดขั้นนี้ <b>{STAGE_COST_CAPS[stage - 1]}</b></p>
      {STAGE_ORBS[stage]?.includes('leap') && (
        <p className="cf-soft">วง COST ในขั้น III และ IV เพิ่มลิมิตรวมอีก {COST_LEAP_BONUS} เป็น {COST_CAP}</p>
      )}
      {intensify.length > 0 && <><h4>โบนัสเมื่อปลดขั้นนี้</h4><Rows rows={statRows(intensify)} /></>}
      <h4>วัสดุที่ใช้ปลด</h4>
      {materials.length > 0
        ? <Rows rows={materials.map(m => ({ name: m.name, value: `x${m.qty}` }))} />
        : <p className="cf-soft">ยังไม่มีข้อมูลวัสดุ</p>}
    </>
  )
}

function ExPicker({ exOptions, exId, onPickEx }: PanelProps) {
  // ตัวที่ใส่อยู่ตอนเปิดรายการขึ้นก่อน และไม่สลับที่ระหว่างเลือก
  const [first] = useState(exId)
  const ordered = [...exOptions].sort((a, b) => Number(b.character_id === first) - Number(a.character_id === first))
  return (
    <>
      <h3>เลือก Overlimit Anchor</h3>
      <p className="cf-soft">ใส่ได้ 1 ชิ้น ไม่ใช้ COST แตะซ้ำเพื่อถอด</p>
      {exOptions.length === 0 && <p className="cf-soft">ยังไม่มี Overlimit Anchor ในระบบ</p>}
      <div className="rf-ex-list">
        {ordered.map(o => {
          const on = o.character_id === exId
          return (
            <button key={o.character_id} type="button" aria-pressed={on} onClick={() => onPickEx(on ? null : o.character_id)}>
              <strong>{anchorLabel(o)}</strong>
              <span><RichText text={o.anchor.description_th || o.anchor.description} plain /></span>
              {o.anchor.exclusive_classes.length > 0 && (
                <small>เฉพาะ {o.anchor.exclusive_classes.map(c => JOB_CLASS_LABEL[c] ?? c).join(', ')}</small>
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}
