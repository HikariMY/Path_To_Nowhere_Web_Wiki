import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { JOB_CLASS_LABEL } from '../../lib/constants'
import { FILE_STATS, alignmentName, statPeers, statStanding, statText, statValue, type RosterCharacter, type StatEnd } from '../../lib/characterFile'
import { startScene } from '../../lib/sceneMotion'
import { tagStyle } from '../../lib/tagHue'
import type { Character } from '../../types/models'
import { BreakName } from '../site/cards'
import { ClassMark, Portrait, RankMark, TagIcon } from './parts'

const BARCODE_BARS = 9

/** ภาพเต็มของตัวละครที่ขยับเอง — เล่นไม่ได้ (เครื่องไม่รองรับ / โหลดข้ามโดเมนไม่ผ่าน) เหลือภาพนิ่ง */
function Scene({ src }: { src: string }) {
  const image = useRef<HTMLImageElement>(null)
  const [readable, setReadable] = useState(true)

  useEffect(() => {
    if (!readable || !image.current) return
    return startScene(image.current, 'cf-live')
  }, [readable, src])

  return (
    <div className="cf-scene" aria-hidden="true">
      <img className="cf-scene-back" src={src} crossOrigin={readable ? 'anonymous' : undefined} alt="" />
      <img
        key={String(readable)}
        ref={image}
        className="cf-scene-front"
        src={src}
        crossOrigin={readable ? 'anonymous' : undefined}
        alt=""
        onError={() => setReadable(false)}
      />
    </div>
  )
}

/** รหัสแฟ้ม พร้อมบาร์โค้ดที่วาดจากตัวเลขในรหัส */
function FileCode({ code }: { code: string }) {
  const digits = code.replace(/\D/g, '').padStart(3, '0').repeat(3).slice(0, BARCODE_BARS)
  return (
    <span className="cf-code">
      <i aria-hidden="true">{[...digits].map((n, i) => <b key={i} style={{ width: 1 + (Number(n) % 4) }} />)}</i>
      {code}
    </span>
  )
}

function Stats({ character, roster }: { character: Character; roster: readonly RosterCharacter[] }) {
  const [end, setEnd] = useState<StatEnd>('max')
  const peers = statPeers(roster, character)
  const extra = [
    { label: 'ช่วงห่างการโจมตี', value: statText(character.stats, 'attack_speed', end) },
    { label: 'บล็อก', value: statText(character.stats, 'block', end) },
  ].filter(x => x.value)
  return (
    <div className="cf-stats">
      <div className="cf-stats-head">
        <p>{peers.length > 1 ? `เทียบ ${JOB_CLASS_LABEL[character.job_class] ?? character.job_class} แรงก์ ${character.rarity} ${peers.length} คน` : 'สเตตัส'}</p>
        <div className="cf-seg" role="group" aria-label="เลเวลของสเตตัส">
          {([['min', 'Lv.1'], ['max', 'Lv.90']] as const).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={end === k} onClick={() => setEnd(k)}>{label}</button>
          ))}
        </div>
      </div>
      <ul>
        {FILE_STATS.map(({ key, label }) => {
          const value = statValue(character.stats, key, end)
          const standing = value !== null && peers.length > 1 ? statStanding(value, peers, key, end) : null
          return (
            <li key={key}>
              <span>{label}</span>
              <strong>{statText(character.stats, key, end) || 'ไม่ทราบ'}</strong>
              <i className="cf-track">{standing && <i style={{ width: `${standing.share * 100}%` }} />}</i>
              <small>{standing && `ที่ ${standing.place}`}</small>
            </li>
          )
        })}
      </ul>
      {extra.length > 0 && <p className="cf-stats-more">{extra.map(x => <span key={x.label}>{x.label} <b>{x.value}</b></span>)}</p>}
    </div>
  )
}

export function FileHeader({ character, roster, reforgeSearch, onTag }: {
  character: Character
  roster: readonly RosterCharacter[]
  /** null = ไม่มี Reforge */
  reforgeSearch: string | null
  onTag: (tag: string) => void
}) {
  const art = character.portrait_url || character.splash_url
  const codes = (character.tags as string[] | null) ?? []
  const tags = (character.ability_tags as string[] | null) ?? []
  const stamps = [character.is_unreleased && 'ยังไม่มาใน Global', character.is_limited && 'Limited'].filter(s => typeof s === 'string')
  return (
    <div className="cf-top">
      {art && <Scene src={art} />}
      <div className="cf-wrap">
        <div className="cf-paper">
          {(codes.length > 0 || stamps.length > 0) && (
            <div className="cf-paper-head">
              {codes.map(code => <FileCode key={code} code={code} />)}
              {stamps.map(s => <span key={s} className="cf-stamp">{s}</span>)}
            </div>
          )}
          <h1 className="cf-name"><BreakName name={character.name} /></h1>
          <p className="cf-meta">
            <RankMark rank={character.rarity} /><ClassMark jobClass={character.job_class} /><span>{alignmentName(character)}</span>
            {reforgeSearch !== null && <Link to={{ search: reforgeSearch }}>มี Reforge <ArrowRight size={16} aria-hidden="true" /></Link>}
          </p>
          {tags.length > 0 && (
            <div className="cf-tags" role="group" aria-label="แท็กความสามารถ">
              {tags.map(tag => (
                <button key={tag} type="button" className="cf-tag" style={tagStyle(tag)} onClick={() => onTag(tag)}>
                  <TagIcon tag={tag} />{tag}
                </button>
              ))}
            </div>
          )}
          <Stats character={character} roster={roster} />
        </div>
      </div>
    </div>
  )
}

/** หัวเล็กของหน้าย่อยอื่น เนื้อหาจะได้ขึ้นมาอยู่จอแรก */
export function CompactHeader({ character }: { character: Character }) {
  return (
    <div className="cf-sub">
      {character.portrait_url && <img className="cf-sub-back" src={character.portrait_url} alt="" />}
      <div className="cf-wrap">
        <Portrait character={character} className="cf-face" />
        <div>
          <h1 className="cf-name"><BreakName name={character.name} /></h1>
          <p className="cf-meta"><RankMark rank={character.rarity} /><ClassMark jobClass={character.job_class} /><span>{alignmentName(character)}</span></p>
        </div>
      </div>
    </div>
  )
}
