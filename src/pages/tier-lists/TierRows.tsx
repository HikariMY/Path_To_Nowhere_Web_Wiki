import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileDialog } from '../../components/character/FileDialog'
import { Art, BreakName, CardFace, CharCard, ClassTag, Rank } from '../../components/site/cards'
import { TierMarkBadge } from '../../components/tier-lists/TierParts'
import type { SiteCharacter } from '../../lib/siteRoster'
import { charsInColumn, findPlacement, readCharDetail } from '../../lib/tierList'
import { tierMark } from '../../lib/tierMarks'
import type { TierRow } from '../../types'
import type { TierListView } from './tierData'

/** ระดับบนสุดที่มีไม่เกินนี้ โชว์เป็นภาพใหญ่ */
const BIG_MAX = 4

const explained = (row: TierRow, id: string) => {
  const detail = readCharDetail(row, id)
  return !!detail.note || (detail.marks?.length ?? 0) > 0
}

export function TierRows({ list, roster, other }: { list: TierListView; roster: readonly SiteCharacter[]; other?: TierListView }) {
  const [picked, setPicked] = useState<string | null>(null)
  const byId = new Map(roster.map(c => [c.id, c]))
  const columns = list.meta.roleColumns
  const filled = list.tiers.filter(t => t.character_ids.length > 0)
  const empty = list.tiers.filter(t => t.character_ids.length === 0)
  const char = picked ? byId.get(picked) : undefined

  const opensDialog = (row: TierRow, id: string) => explained(row, id) || !!(other && findPlacement(other.tiers, id))

  const card = (row: TierRow, id: string) => {
    const c = byId.get(id)
    if (!c) return null
    // มีเหตุผลกำกับหรือเทียบอีกเซิร์ฟได้ = เปิดกล่องอ่านก่อน ไม่มีก็ไปหน้าตัวละครเลย
    if (!opensDialog(row, id)) return <CharCard key={id} character={c} />
    const { marks = [], note } = readCharDetail(row, id)
    return (
      <button key={id} type="button" className="card cut" aria-haspopup="dialog" onClick={() => setPicked(id)}>
        <CardFace character={c} note={note ? 'มีหมายเหตุ' : undefined} />
        {marks.length > 0 && <span className="mks">{marks.map(m => <TierMarkBadge key={m} mark={m} />)}</span>}
      </button>
    )
  }

  return (
    <>
      <ol className="tl2">
        {filled.map((row, i) => {
          const lead = i === 0 && columns.length < 2 && row.character_ids.length <= BIG_MAX && !row.character_ids.some(id => opensDialog(row, id))
          return (
            <li key={`${i}-${row.label}`} className={lead ? 'first' : undefined}>
              <h3 className="num"><span className="sr-only">ระดับ </span>{row.label}</h3>
              <div>
                {row.note && <p className="soft tnote">{row.note}</p>}
                {lead
                  ? <div className="tps">{row.character_ids.map(id => { const c = byId.get(id); return c && <BigCard key={id} character={c} /> })}</div>
                  : (columns.length > 1 ? columns : ['']).map((column, ci) => {
                    const ids = charsInColumn(row, ci, columns.length)
                    return ids.length > 0 && (
                      <div key={ci}>
                        {column && <h4 className="soft tcol">{column}</h4>}
                        <div className="tcs">{ids.map(id => card(row, id))}</div>
                      </div>
                    )
                  })}
              </div>
            </li>
          )
        })}
      </ol>
      {list.tiers.length === 0 && <p className="soft empty">เทียร์ลิสต์นี้ยังไม่มีข้อมูล</p>}
      {empty.length > 0 && <p className="soft empty">ยังไม่ได้จัดใครลงใน {empty.map(t => t.label).join(', ')}</p>}
      {char && <PlacementDialog character={char} list={list} other={other} onClose={() => setPicked(null)} />}
    </>
  )
}

function BigCard({ character }: { character: SiteCharacter }) {
  return (
    <Link className="tp" to={`/characters/${character.slug}`}>
      <Art character={character} whole />
      <span><Rank rank={character.rarity} /><strong className="nm1"><BreakName name={character.name} /></strong><ClassTag jobClass={character.job_class} /></span>
    </Link>
  )
}

function PlacementDialog({ character, list, other, onClose }: {
  character: SiteCharacter
  list: TierListView
  other?: TierListView
  onClose: () => void
}) {
  const at = findPlacement(list.tiers, character.id)
  const elsewhere = other && findPlacement(other.tiers, character.id)
  if (!at) return null
  return (
    <FileDialog title={`${character.name}, ระดับ ${list.tiers[at.tierIndex].label}`} onClose={onClose}>
      <div className="plc">
        {(at.detail.marks ?? []).map(m => <p key={m} className="mkl"><TierMarkBadge mark={m} /><span><strong>{tierMark(m)?.label}</strong> {tierMark(m)?.th}</span></p>)}
        <p>{at.detail.note || 'ยังไม่มีหมายเหตุสำหรับตัวนี้'}</p>
        {other && elsewhere && (
          <p>{other.meta.server === 'cn' ? 'ในเซิร์ฟจีน' : 'ใน Global'} อยู่ระดับ {other.tiers[elsewhere.tierIndex].label} <Link className="more" to={`/tier-lists/${other.id}`}>ดูเทียร์ลิสต์นั้น</Link></p>
        )}
        <Link className="btn main" to={`/characters/${character.slug}`}>ดูหน้าตัวละคร</Link>
      </div>
    </FileDialog>
  )
}
