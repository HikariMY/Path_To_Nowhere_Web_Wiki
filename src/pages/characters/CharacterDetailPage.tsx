import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronLeft } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ClassSection } from '../../components/character/ClassSection'
import { CompactHeader, FileHeader } from '../../components/character/CharacterHeader'
import { CrimebrandSection } from '../../components/character/CrimebrandSection'
import { InfoSection } from '../../components/character/InfoSection'
import { ShacklesSection } from '../../components/character/ShacklesSection'
import { SkillsSection } from '../../components/character/SkillsSection'
import { TagDialog } from '../../components/character/TagDialog'
import { PageLoader } from '../../components/ui/Spinner'
import { useAbilityTags } from '../../hooks/useAbilityTags'
import {
  neighbours, sectionFromParams, sectionSearch, visibleSections, type RosterCharacter,
} from '../../lib/characterFile'
import { encodeBuild, parseReforge } from '../../lib/reforge'
import { REFORGE_IN_GLOBAL } from '../../lib/serverStatus'
import { parseSkins } from '../../lib/skins'
import { supabase } from '../../lib/supabase'
import type { Character, CharacterSkill, ReforgeGuideBuild, ShackleBreak } from '../../types/models'
import { CharacterGuidesSection } from './CharacterGuidesSection'
import { CharacterReforgeTab } from './CharacterReforgeTab'

const ROSTER_COLUMNS = 'id,slug,name,rarity,job_class,stats,is_unreleased,portrait_url,portrait_pos,portrait_zoom,release_order,ability_tags'

/** รายชื่อทุกตัว ใช้เทียบสเตตัส หาคนคลาสเดียวกัน และลิงก์ก่อนหน้า/ถัดไป — โหลดครั้งเดียวต่อการเปิดหน้านี้ */
function useRoster(): RosterCharacter[] {
  const [roster, setRoster] = useState<RosterCharacter[]>([])
  useEffect(() => {
    let cancelled = false
    supabase.from('characters').select(ROSTER_COLUMNS).order('release_order', { ascending: false })
      .then(({ data, error }) => {
        if (error) console.error('โหลดรายชื่อตัวละครไม่สำเร็จ', error)
        else if (!cancelled) setRoster(data as unknown as RosterCharacter[])
      })
    return () => { cancelled = true }
  }, [])
  return roster
}

export function CharacterDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>()
  const roster = useRoster()
  // key = เปลี่ยนตัวละครแล้วเริ่มใหม่ทั้งหน้า ไม่มีข้อมูลของตัวเก่าค้าง
  return <CharacterLoader key={slug} slug={slug} roster={roster} />
}

function CharacterLoader({ slug, roster }: { slug: string; roster: readonly RosterCharacter[] }) {
  const [state, setState] = useState<{ character: Character | null; error: boolean } | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase.from('characters').select('*').eq('slug', slug).maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('โหลดตัวละครไม่สำเร็จ', error)
        if (!cancelled) setState({ character: data, error: error !== null })
      })
    return () => { cancelled = true }
  }, [slug])

  if (!state) return <PageLoader />
  if (!state.character) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center">
        <p className="text-ptn-muted">{state.error ? 'โหลดข้อมูลไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง' : 'ไม่พบตัวละครนี้'}</p>
        <Link to="/characters" className="mt-2 text-sm text-ptn-cyan hover:underline">กลับไปหน้าตัวละคร</Link>
      </div>
    )
  }
  return <CharacterFile character={state.character} roster={roster} />
}

function CharacterFile({ character, roster }: { character: Character; roster: readonly RosterCharacter[] }) {
  const [params, setParams] = useSearchParams()
  const { descriptions } = useAbilityTags()
  const [openTag, setOpenTag] = useState<string | null>(null)

  const reforge = parseReforge(character.reforge)
  const sections = visibleSections(reforge !== null)
  const section = sectionFromParams(params, reforge !== null)
  const next = sections[sections.findIndex(s => s.id === section) + 1]
  const { newer, older } = neighbours(roster, character.id)

  const skills = (character.skills as CharacterSkill[] | null) ?? []
  const shackles = (character.shackles as ShackleBreak[] | null) ?? []
  const overview = (character.overview_cards as { title: string; content: string }[] | null) ?? []

  // เปิดหน้าย่อยใหม่: ขึ้นบนสุดและย้ายโฟกัสไปหัวข้อ · แท็บที่เปิดอยู่ต้องเห็นบนจอแคบ
  const nav = useRef<HTMLDivElement>(null)
  const shown = useRef<string | null>(null)
  useEffect(() => {
    const row = nav.current
    const tab = row?.querySelector<HTMLElement>('[aria-current]')
    if (row && tab) row.scrollLeft = tab.offsetLeft - row.offsetLeft - 80
    const moved = shown.current !== null && shown.current !== section
    if (shown.current !== section) window.scrollTo(0, 0)
    shown.current = section
    if (moved) document.getElementById('cf-section')?.focus({ preventScroll: true })
  }, [section])

  // ปุ่มในไกด์: ส่ง build ผ่าน URL เดียวกับลิงก์แชร์
  const openReforgeBuild = (build: ReforgeGuideBuild) => {
    setParams({
      tab: 'reforge',
      ...(build.nodes.length > 0 ? { build: encodeBuild(build.nodes) } : {}),
      ...(build.ex ? { ex: build.ex } : {}),
    })
  }

  // ชื่อเฉพาะในคำอธิบายที่ตรงกับแท็ก กดดูความหมายได้
  const tagNames = new Map(Object.keys(descriptions).map(t => [t.toLowerCase(), t]))
  const onTerm = (term: string) => {
    const tag = tagNames.get(term.trim().toLowerCase())
    return tag ? () => setOpenTag(tag) : null
  }

  return (
    <article className="cf">
      <Link to="/characters" className="cf-back"><ChevronLeft size={18} aria-hidden="true" /> ตัวละคร</Link>
      {section === 'info'
        ? <FileHeader character={character} roster={roster} reforgeSearch={reforge ? sectionSearch(params, 'reforge') : null} onTag={setOpenTag} />
        : <CompactHeader character={character} />}

      <nav className="cf-nav" aria-label={`หน้าของ ${character.name}`}>
        <div className="cf-wrap" ref={nav}>
          {sections.map(s => (
            <Link key={s.id} to={{ search: sectionSearch(params, s.id) }} aria-current={s.id === section ? 'page' : undefined}>
              {s.label}
              {s.id === 'reforge' && !REFORGE_IN_GLOBAL && <small title="ข้อมูลจากเซิร์ฟจีน ยังไม่เปิดใน Global">CN</small>}
            </Link>
          ))}
        </div>
      </nav>

      <div className="cf-wrap cf-body">
        {section === 'info' && <InfoSection character={character} skins={parseSkins(character.skins)} />}
        {section === 'skills' && <SkillsSection skills={skills} overview={overview} onTerm={onTerm} />}
        {section === 'shackles' && <ShacklesSection shackles={shackles} onTerm={onTerm} />}
        {section === 'crimebrand' && <CrimebrandSection character={character} onTerm={onTerm} />}
        {section === 'reforge' && reforge && <CharacterReforgeTab character={character} data={reforge} skills={skills} />}
        {section === 'class' && <ClassSection character={character} roster={roster} />}
        {section === 'guides' && (
          <section>
            <h2 id="cf-section" tabIndex={-1}>ไกด์</h2>
            <CharacterGuidesSection
              key={params.get('src') ?? 'web'}
              characterName={character.name}
              initialSource={params.get('src') === 'cn' ? 'cn' : 'web'}
              characterId={character.id}
              skills={skills}
              shackles={shackles}
              reforge={reforge}
              jobClass={character.job_class}
              onOpenReforge={openReforgeBuild}
            />
          </section>
        )}

        <div className="cf-ends">
          {next && (
            <Link className="cf-btn cf-btn-main" to={{ search: sectionSearch(params, next.id) }}>
              ต่อไป {next.label} <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
          <nav aria-label="ตัวละครก่อนหน้าและถัดไป">
            {newer ? <Link to={`/characters/${newer.slug}`}><small>ใหม่กว่า</small><strong>{newer.name}</strong></Link> : <span />}
            {older ? <Link to={`/characters/${older.slug}`}><small>เก่ากว่า</small><strong>{older.name}</strong></Link> : <span />}
          </nav>
        </div>
      </div>

      {openTag && <TagDialog tag={openTag} description={descriptions[openTag]} roster={roster.filter(c => c.id !== character.id)} onClose={() => setOpenTag(null)} />}
    </article>
  )
}
