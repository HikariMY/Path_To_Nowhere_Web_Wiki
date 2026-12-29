import type { ReforgeNode } from '../../types/models'
import { formatStat, nodeName, nodeTitle } from './reforgeStyle'

/** โหนดวงกลม: COST มุมขวาบน ชื่ออยู่ใต้โหนดเสมอ · skillIcon = ไอคอนสกิลที่โหนดนี้อัปเกรด */
export function ReforgeNodeButton({ node, active, selected, skillIcon, onSelect }: {
  node: ReforgeNode
  active: boolean
  selected: boolean
  skillIcon?: string
  onSelect: () => void
}) {
  const icon = node.icon_url || skillIcon
  const stat = node.stats?.[0]
  return (
    <button
      type="button"
      className="rf-node"
      data-node={node.id}
      data-selected={selected || undefined}
      aria-pressed={active}
      onClick={onSelect}
    >
      <span className="rf-disc">
        {icon
          ? <img src={icon} alt="" />
          : stat ? <b className="rf-value">{formatStat(stat)}</b> : <span className="rf-initial">{nodeName(node).charAt(0)}</span>}
        <span className="rf-cost"><span className="sr-only">COST </span>{node.cost}</span>
      </span>
      <span className="rf-label">{nodeTitle(node)}</span>
    </button>
  )
}
