import { useEffect, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Character, SkillRange } from '../../types/models'
import type { CharacterCrimebrandBuildRow, CrimebrandRow } from '../../types/database.types'
import { RichText } from './RichText'
import { RangeGrid } from './parts'

type OnTerm = (term: string) => (() => void) | null
type Brand = Pick<CrimebrandRow, 'id' | 'name' | 'slug' | 'icon_url' | 'artwork_url' | 'effects' | 'set_bonus'>
interface Effect { piece: number; name: string; min: string; max: string }
interface Slot { brand: Brand | undefined; piece: number }
interface Exclusive { name?: string; image_url?: string; description?: string; flavor_text?: string; hasRange?: boolean; range?: SkillRange | null }

const PIECE = ['I', 'II', 'III']
const SHOWN = 3

const effectsOf = (b: Brand): Effect[] => (Array.isArray(b.effects) ? b.effects as unknown as Effect[] : [])

function useBuilds(characterId: string) {
  const [state, setState] = useState<{ builds: CharacterCrimebrandBuildRow[]; brands: Brand[] } | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      const { data, error } = await supabase.from('character_crimebrand_builds').select('*').eq('character_id', characterId).order('sort_order')
      if (error) throw error
      const builds = data as CharacterCrimebrandBuildRow[]
      const ids = [...new Set(builds.flatMap(b => [b.slot1_cb_id, b.slot2_cb_id, b.slot3_cb_id]).filter(id => id !== null))]
      const brands = ids.length > 0
        ? await supabase.from('crimebrands').select('id,name,slug,icon_url,artwork_url,effects,set_bonus').in('id', ids)
        : { data: [], error: null }
      if (brands.error) throw brands.error
      if (!cancelled) setState({ builds, brands: brands.data as Brand[] })
    }
    load().catch((e: unknown) => {
      console.error('โหลดบิลด์ Crimebrand ไม่สำเร็จ', e)
      if (!cancelled) setFailed(true)
    })
    return () => { cancelled = true }
  }, [characterId])
  return { state, failed }
}

function BrandDetail({ brand, pieces, onTerm }: { brand: Brand; pieces: number[]; onTerm: OnTerm }) {
  const all = effectsOf(brand)
  const mine = all.filter(e => pieces.includes(e.piece) && e.name)
  const full = all.length > 0 && all.every(e => pieces.includes(e.piece))
  return (
    <details className="cf-mini">
      <summary><span>{brand.name} <span className="cf-soft">{pieces.map(p => PIECE[p - 1]).join(' ')}</span></span><ChevronDown size={18} aria-hidden="true" /></summary>
      {mine.length > 0 && <p className="cf-text">{mine.map(e => `ชิ้น ${PIECE[e.piece - 1]}: ${e.name} ${e.max}`).join('\n')}</p>}
      {brand.set_bonus && (full
        ? <p className="cf-text"><RichText text={brand.set_bonus} onTerm={onTerm} /></p>
        : <p className="cf-soft">ใส่ไม่ครบเซ็ต ผลของเซ็ตอาจไม่ทำงาน</p>)}
      <Link className="cf-more" to={`/crimebrands/${brand.slug}`}>เปิด {brand.name} <ArrowRight size={16} aria-hidden="true" /></Link>
    </details>
  )
}

function Build({ build, brands, onTerm }: { build: CharacterCrimebrandBuildRow; brands: readonly Brand[]; onTerm: OnTerm }) {
  const slots: Slot[] = ([
    [build.slot1_cb_id, build.slot1_piece], [build.slot2_cb_id, build.slot2_piece], [build.slot3_cb_id, build.slot3_piece],
  ] as const).map(([id, piece], i) => ({ brand: brands.find(b => b.id === id), piece: piece ?? i + 1 }))
  const used = [...new Set(slots.map(s => s.brand).filter(b => b !== undefined))]
  return (
    <li>
      <div className="cf-pieces">
        {slots.map(({ brand, piece }, i) => {
          const image = brand?.artwork_url || brand?.icon_url
          return <span key={i}>{image && <img src={image} alt="" loading="lazy" />}<b>{PIECE[piece - 1]}</b></span>
        })}
      </div>
      <div>
        <h4>{build.build_name}</h4>
        {build.description && <p className="cf-text">{build.description}</p>}
        {used.map(b => <BrandDetail key={b.id} brand={b} pieces={slots.filter(s => s.brand === b).map(s => s.piece)} onTerm={onTerm} />)}
      </div>
    </li>
  )
}

function ExclusiveCard({ data, onTerm }: { data: Exclusive; onTerm: OnTerm }) {
  const quote = data.flavor_text?.trim().replace(/^["“]|["”]$/g, '')
  return (
    <div className="cf-sheet cf-exclusive">
      {data.image_url && <img src={data.image_url} alt="" />}
      <div>
        <p className="cf-stamp">ชิ้นเฉพาะตัว</p>
        <h3>{data.name}</h3>
        {data.description && <p className="cf-text"><RichText text={data.description} onTerm={onTerm} /></p>}
        {data.hasRange && (data.range?.cells?.length ?? 0) > 0 && <RangeGrid range={data.range as SkillRange} />}
        {quote && <p className="cf-quote">“{quote}”</p>}
      </div>
    </div>
  )
}

export function CrimebrandSection({ character, onTerm }: { character: Character; onTerm: OnTerm }) {
  const { state, failed } = useBuilds(character.id)
  const exclusive = character.exclusive_crimebrand as Exclusive | null
  const legacy = (character.crimebrand_sets as { name: string; images?: string[]; description?: string }[] | null) ?? []
  const builds = state?.builds ?? []
  const row = (b: CharacterCrimebrandBuildRow) => <Build key={b.id} build={b} brands={state?.brands ?? []} onTerm={onTerm} />
  return (
    <section>
      <h2 id="cf-section" tabIndex={-1}>Crimebrand</h2>
      {exclusive?.name && <ExclusiveCard data={exclusive} onTerm={onTerm} />}
      {failed && <p className="cf-sheet cf-pad cf-soft">โหลดบิลด์แนะนำไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</p>}
      {!state && !failed && <p className="cf-sheet cf-pad cf-soft" role="status">กำลังโหลดบิลด์แนะนำ</p>}
      {builds.length > 0 && (
        <div className="cf-sheet">
          <h3 className="cf-sheet-head">บิลด์แนะนำ {builds.length} แบบ</h3>
          <ul className="cf-builds">{builds.slice(0, SHOWN).map(row)}</ul>
          {builds.length > SHOWN && (
            <details className="cf-fold">
              <summary>ดูอีก {builds.length - SHOWN} แบบ<ChevronDown size={20} aria-hidden="true" /></summary>
              <ul className="cf-builds">{builds.slice(SHOWN).map(row)}</ul>
            </details>
          )}
        </div>
      )}
      {(state || failed) && builds.length === 0 && (legacy.length > 0 ? (
        <div className="cf-sheet">
          <h3 className="cf-sheet-head">บิลด์แนะนำ {legacy.length} แบบ</h3>
          <ul className="cf-builds">
            {legacy.map((set, i) => (
              <li key={i}>
                <div className="cf-pieces">{(set.images ?? []).filter(Boolean).map((src, j) => <span key={j}><img src={src} alt="" loading="lazy" /></span>)}</div>
                <div><h4>{set.name}</h4><p className="cf-text">{set.description}</p></div>
              </li>
            ))}
          </ul>
        </div>
      ) : state && <p className="cf-sheet cf-pad cf-soft">ยังไม่มีบิลด์แนะนำ</p>)}
    </section>
  )
}
