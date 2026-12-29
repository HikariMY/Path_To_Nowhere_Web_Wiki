import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Link2 } from 'lucide-react'
import { formatDate } from '../../lib/utils'
import { useToast } from '../../components/ui/Toast'
import { COST_CAP, activateAll, decodeBuild, encodeBuild, sanitizeBuild, sumStats, toggleNode, totalCost } from '../../lib/reforge'
import { useExAnchorOptions } from '../../hooks/useExAnchorOptions'
import type { CharacterSkill, ReforgeData } from '../../types/models'
import { ReforgeTree, type ReforgeSelection } from '../../components/reforge/ReforgeTree'
import { ReforgeDetailPanel } from '../../components/reforge/ReforgeDetailPanel'
import { formatStat, statLabel } from '../../components/reforge/reforgeStyle'
import { REFORGE_CHECKED_AT, REFORGE_IN_GLOBAL } from '../../lib/serverStatus'

/**
 * หน้า Reforge — ผู้เล่นเปิด/ปิดโหนดได้อิสระเพื่อดูผลก่อนไปทำในเกม
 * build เก็บใน URL (?build=a.b.c&ex=<character_id>) เพื่อแชร์ลิงก์ได้ ไม่บันทึกลง DB
 * ไกด์ที่แนบ build ก็เปิดผ่าน URL เดียวกันนี้
 */
export function CharacterReforgeTab({ character, data, skills }: {
  character: { id: string; job_class: string }
  data: ReforgeData
  skills: readonly CharacterSkill[]
}) {
  const { toast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  // ?build= ใน URL มาก่อน Recommended Set ชุดแรก
  const [activeIds, setActiveIds] = useState<string[]>(() => {
    const fromUrl = decodeBuild(data, searchParams.get('build'))
    return fromUrl.length > 0 ? fromUrl : sanitizeBuild(data, data.presets[0]?.node_ids ?? [])
  })
  // ลิงก์ที่มี build แต่ไม่มี ex แปลว่าคนแชร์ไม่ได้ใส่ EX ไม่ใช่ให้เติมค่าเริ่มต้น
  const [exId, setExId] = useState<string | null>(() =>
    searchParams.get('ex') ?? (!searchParams.has('build') && data.ex_anchor ? character.id : null))
  const [selection, setSelection] = useState<ReforgeSelection>(null)
  const exOptions = useExAnchorOptions(character.job_class)

  // ซิงก์ build ลง URL (replace — ไม่ให้ปุ่มย้อนกลับเต็มไปด้วยทุกคลิก)
  useEffect(() => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      next.set('tab', 'reforge')
      if (activeIds.length > 0) next.set('build', encodeBuild(activeIds))
      else next.delete('build')
      if (exId) next.set('ex', exId)
      else next.delete('ex')
      return next
    }, { replace: true, preventScrollReset: true })
  }, [activeIds, exId, setSearchParams])

  const ex = useMemo(() => exOptions.find(o => o.character_id === exId) ?? null, [exOptions, exId])
  const used = totalCost(data, activeIds)
  const over = used - COST_CAP
  const totals = sumStats(data, activeIds)
  const toggle = (id: string) => setActiveIds(prev => toggleNode(data, prev, id))

  // แตะครั้งแรกเปิดและอธิบาย · โหนดที่เปิดอยู่แล้วแค่อธิบาย · แตะซ้ำจึงปิด
  const onSelect = (next: ReforgeSelection) => {
    if (next?.kind === 'node') {
      const isOn = activeIds.includes(next.id)
      const again = selection?.kind === 'node' && selection.id === next.id
      if (!isOn || again) toggle(next.id)
    }
    setSelection(next)
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast('คัดลอกลิงก์ build แล้ว', 'success')
    } catch {
      toast('คัดลอกไม่สำเร็จ คัดลอกจากแถบที่อยู่แทนได้', 'error')
    }
  }

  return (
    <section className="cf-reforge">
      <h2 id="cf-section" tabIndex={-1}>Reforge</h2>
      <p className="cf-soft cf-lede">
        แตะโหนดเพื่อเปิดและอ่านผล แตะซ้ำเพื่อปิด
        {!REFORGE_IN_GLOBAL && ` ข้อมูลล่วงหน้าจากเซิร์ฟจีน เช็กใน Global เมื่อ ${formatDate(REFORGE_CHECKED_AT, { day: 'numeric', month: 'short', year: 'numeric' })} ยังไม่มีระบบนี้ ของจริงอาจต่างออกไป`}
      </p>
      <div className="cf-sheet">
        <div className="cf-meter" data-over={over > 0 || undefined}>
          <p aria-live="polite">COST <b>{used}</b> / {COST_CAP}{over > 0 && <strong> เกิน {over}</strong>}</p>
          <span className="cf-track"><i style={{ width: `${Math.min(used / COST_CAP, 1) * 100}%` }} /></span>
          <div>
            {data.presets.map(p => (
              <button key={p.id} type="button" className="cf-btn" onClick={() => setActiveIds(sanitizeBuild(data, p.node_ids))}>{p.name}</button>
            ))}
            <button type="button" className="cf-btn" onClick={() => setActiveIds(activateAll(data))}>เปิดทั้งหมด</button>
            <button type="button" className="cf-btn" disabled={activeIds.length === 0} onClick={() => setActiveIds([])}>ล้าง</button>
            <button type="button" className="cf-btn" onClick={copyLink} aria-label="คัดลอกลิงก์ build"><Link2 size={18} aria-hidden="true" /><span className="cf-wide">แชร์</span></button>
          </div>
        </div>
        <div className="cf-board">
          <ReforgeTree
            data={data}
            activeIds={activeIds}
            selection={selection}
            onSelect={onSelect}
            ex={{ active: exId !== null, iconUrl: ex?.anchor.icon_url }}
            skills={skills}
          />
          <ReforgeDetailPanel
            data={data}
            activeIds={activeIds}
            selection={selection}
            onSelect={setSelection}
            onToggle={toggle}
            exOptions={exOptions}
            exId={exId}
            onPickEx={setExId}
          />
        </div>
        {totals.length > 0 && (
          <div className="cf-totals">
            <h3>สเตตัสรวมเมื่อปลดครบ 4 ขั้น</h3>
            <ul>{totals.map(s => <li key={s.label + s.unit}>{statLabel(s.label)} <b>{formatStat(s)}</b></li>)}</ul>
          </div>
        )}
      </div>
    </section>
  )
}
