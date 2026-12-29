import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Search, Filter, Users, ChevronDown, SlidersHorizontal, Network, Heart } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import type { Character } from '../../types'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { PageLoader } from '../../components/ui/Spinner'
import { JOB_CLASS_LABEL, ALIGNMENT_LABEL, ALIGNMENT_ICON } from '../../lib/constants'
import { cn } from '../../lib/utils'
import { parseReforge } from '../../lib/reforge'
import { isNewCharacter } from '../../lib/newBadge'
import { useFavorites } from '../../hooks/useFavorites'
import { FavoriteButton } from '../../components/characters/FavoriteButton'
import { useAbilityTags } from '../../hooks/useAbilityTags'

// ── Tendency icons from /TenIcon/ ────────────────────────────────────────
const TENDENCY_ICON_PATH: Record<string, string> = {
  fury:      '/TenIcon/fury.png',
  arcane:    '/TenIcon/arcane.png',
  breaker:   '/TenIcon/umbra.png',
  guard:     '/TenIcon/endura.png',
  inclusion: '/TenIcon/catalyst.png',
  reticle:   '/TenIcon/reticle.png',
}

// collab (CN Exclusive) characters
const COLLAB_SLUGS = new Set([
  'wolverine', 'jolyne-cujoh', 'jotaro-kujo', 'ermes-costello',
  'ff', 'narciso-anastasia', 'weather-forecast',
])

const RARITY_COLOR: Record<string, string> = {
  S: '#FFD700', A: '#C084FC', B: '#60A5FA', C: '#6EE7B7',
}


export function CharactersPage() {
  const { groups: abilityTagGroups } = useAbilityTags()
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [filterRarity, setFilterRarity] = useState('')
  const [filterClass, setFilterClass] = useState('')
  const [filterFaction, setFilterFaction] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [showTagFilter, setShowTagFilter] = useState(false)
  const [sort, setSort] = useState<'release' | 'alpha'>('release')
  const [onlyReforge, setOnlyReforge] = useState(false)
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const favorites = useFavorites()

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    )
  }

  useEffect(() => {
    supabase.from('characters').select('*')
      .then(({ data, error }) => {
        if (error) {
          console.error('โหลดรายชื่อตัวละครไม่สำเร็จ', error)
          setLoadFailed(true)
        }
        // ใหม่สุดขึ้นก่อน
        setCharacters([...(data ?? [])].sort((x, y) => (y.release_order ?? 0) - (x.release_order ?? 0)))
        setLoading(false)
      })
  }, [])

  // ตัวละครที่มีข้อมูล Reforge ใช้ได้จริง — คำนวณครั้งเดียวต่อรายการ
  const reforgeIds = useMemo(
    () => new Set(characters.filter(c => parseReforge(c.reforge) !== null).map(c => c.id)),
    [characters],
  )

  const filtered = (() => {
    let out = characters.filter(c => {
      if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false
      if (filterRarity && c.rarity !== filterRarity) return false
      if (filterClass && c.job_class !== filterClass) return false
      if (filterFaction && c.faction !== filterFaction) return false
      if (onlyReforge && !reforgeIds.has(c.id)) return false
      if (onlyFavorites && !favorites.ids.has(c.id)) return false
      if (selectedTags.length > 0) {
        const charTags = (c.ability_tags as string[] | null) || []
        if (!selectedTags.some(t => charTags.includes(t))) return false
      }
      return true
    })
    if (sort === 'alpha') out = [...out].sort((a, b) => a.name.localeCompare(b.name, 'th'))
    return out
  })()

  const classes = [...new Set(characters.map(c => c.job_class))].sort()
  const factions = [...new Set(characters.map(c => c.faction))].sort()

  if (loading) return <PageLoader />

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* ── Top bar: search + filters ── */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex-1 min-w-[200px] max-w-sm">
          <Input
            placeholder="ค้นหาตัวละคร..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            icon={<Search size={14} />}
          />
        </div>

        <Select value={filterClass} onChange={e => setFilterClass(e.target.value)} className="w-36">
          <option value="">All Tendencies</option>
          {classes.map(c => <option key={c} value={c}>{JOB_CLASS_LABEL[c] || c}</option>)}
        </Select>

        <Select value={filterFaction} onChange={e => setFilterFaction(e.target.value)} className="w-36">
          <option value="">All Alignments</option>
          {factions.map(f => <option key={f} value={f}>{ALIGNMENT_LABEL[f] || f.toUpperCase()}</option>)}
        </Select>

        <div className="flex items-center gap-1">
          {(['release', 'alpha'] as const).map(s => (
            <button
              key={s}
              onClick={() => setSort(s)}
              className={cn(
                'px-3 py-1.5 rounded text-xs font-medium border transition-all',
                sort === s
                  ? 'bg-ptn-red text-white border-ptn-red'
                  : 'border-ptn-border text-ptn-muted hover:text-ptn-text',
              )}
            >
              {s === 'release' ? 'วันที่ออก' : 'ตามชื่อ'}
            </button>
          ))}
        </div>
      </div>

      {/* Rarity filter + count */}
      <div className="flex items-center gap-2 mb-5 flex-wrap">
        <Filter size={13} className="text-ptn-disabled" />
        {[
          { v: '', label: 'ทั้งหมด', color: '#888' },
          { v: 'S', label: 'S-Rank', color: '#FFD700' },
          { v: 'A', label: 'A-Rank', color: '#C084FC' },
          { v: 'B', label: 'B-Rank', color: '#60A5FA' },
          { v: 'C', label: 'C-Rank', color: '#6EE7B7' },
        ].map(({ v, label, color }) => (
          <button
            key={v}
            onClick={() => setFilterRarity(v)}
            className={cn(
              'px-3 py-1 rounded text-xs font-medium border transition-all',
              filterRarity === v
                ? 'text-white'
                : 'border-ptn-border text-ptn-muted hover:border-ptn-border/80'
            )}
            style={filterRarity === v ? { borderColor: color, background: `${color}20`, color } : {}}
          >
            {label}
          </button>
        ))}
        {reforgeIds.size > 0 && (
          <button
            onClick={() => setOnlyReforge(v => !v)}
            aria-pressed={onlyReforge}
            className={cn(
              'flex items-center gap-1 px-3 py-1 rounded text-xs font-medium border transition-all',
              onlyReforge
                ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                : 'border-ptn-border text-ptn-muted hover:border-ptn-border/80'
            )}
          >
            <Network size={12} /> มี Reforge
          </button>
        )}
        {favorites.enabled && (
          <button
            onClick={() => setOnlyFavorites(v => !v)}
            aria-pressed={onlyFavorites}
            className={cn(
              'flex items-center gap-1 px-3 py-1 rounded text-xs font-medium border transition-all',
              onlyFavorites
                ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                : 'border-ptn-border text-ptn-muted hover:border-ptn-border/80'
            )}
          >
            <Heart size={12} className={onlyFavorites ? 'fill-current' : ''} /> เฉพาะที่ชอบ ({favorites.ids.size})
          </button>
        )}
        <span className="text-xs text-ptn-disabled ml-1">{filtered.length} ตัว</span>
      </div>

      {/* ── Ability Tags filter ── */}
      <div className="mb-5">
        <button
          onClick={() => setShowTagFilter(v => !v)}
          className="flex items-center gap-2 text-sm text-ptn-muted hover:text-ptn-text transition-colors"
        >
          <SlidersHorizontal size={13} />
          ตัวกรองความสามารถ
          {selectedTags.length > 0 && (
            <span className="text-xs text-ptn-cyan font-medium">({selectedTags.length})</span>
          )}
          <ChevronDown size={13} className={`transition-transform ${showTagFilter ? 'rotate-180' : ''}`} />
        </button>

        {showTagFilter && (
          <div className="mt-3 p-4 bg-ptn-elevated rounded-lg border border-ptn-border space-y-4">
            {abilityTagGroups.map(group => (
              <div key={group.label}>
                <p className="text-xs font-semibold mb-2" style={{ color: group.text }}>{group.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {group.tags.map(tag => {
                    const active = selectedTags.includes(tag)
                    return (
                      <button
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        style={{
                          background: active ? group.bg : 'transparent',
                          borderColor: active ? group.border : '#2a2a3a',
                          color: active ? group.text : '#555',
                        }}
                        className="text-xs px-2.5 py-1 rounded border transition-all hover:opacity-90"
                      >
                        {tag}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
            {selectedTags.length > 0 && (
              <button
                onClick={() => setSelectedTags([])}
                className="text-xs text-ptn-red hover:underline"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-ptn-muted">
          <Users size={48} className="mx-auto mb-4 opacity-30" />
          <p>{loadFailed
            ? 'โหลดรายชื่อตัวละครไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง'
            : onlyFavorites && favorites.ids.size === 0
            ? 'ยังไม่มีตัวละครโปรด — กดหัวใจบนการ์ดเพื่อเก็บไว้'
            : 'ไม่พบตัวละครที่ตรงกับเงื่อนไข'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-6 gap-2 md:gap-3">
          {filtered.map(char => (
            <CharacterCard
              key={char.id}
              character={char}
              hasReforge={reforgeIds.has(char.id)}
              favorite={favorites.ids.has(char.id)}
              onToggleFavorite={() => favorites.toggle(char.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface CharacterCardProps {
  character: Character
  hasReforge: boolean
  favorite: boolean
  onToggleFavorite: () => void
}

function CharacterCard({ character, hasReforge, favorite, onToggleFavorite }: CharacterCardProps) {
  const color = RARITY_COLOR[character.rarity] || '#888'
  const mbccId = (character.tags as string[])?.[0] || ''
  const isCN = COLLAB_SLUGS.has(character.slug)
  const unreleased = character.is_unreleased || !character.portrait_url
  const charIsNew = isNewCharacter(character)
  const tendencyIcon = TENDENCY_ICON_PATH[character.job_class]
  const hasCoreDMG = ((character.ability_tags as string[] | null) || []).includes('Core DMG')
  const isLimited = character.is_limited && !isCN

  const borderDefault = isLimited ? '2px solid #C8860A' : `1px solid ${color}35`
  const borderHover   = isLimited ? '2px solid #F5A623' : `1px solid ${color}80`
  const shadowDefault = isLimited ? '0 0 10px 2px rgba(200,134,10,0.45), 0 0 0 1px rgba(200,134,10,0.15)' : 'none'
  const shadowHover   = isLimited ? '0 0 18px 5px rgba(245,166,35,0.6), 0 0 0 1px rgba(245,166,35,0.25)' : 'none'

  return (
    // ปุ่มหัวใจอยู่ข้าง Link (ไม่ใช่ข้างใน) — ปุ่มซ้อนใน <a> ผิดหลัก HTML และ screen reader อ่านเพี้ยน
    <div className="slash-cc-wrap group relative">
    <Link to={`/characters/${character.slug}`} className="block">
      <div
        className="slash-cc relative rounded-lg overflow-hidden aspect-[2/3] bg-ptn-elevated
          transition-all duration-300 hover:-translate-y-0.5"
        // --rc = สีแรงค์ ให้ธีม Slash ใช้กับแสงปาดและแถบเหนือชื่อ (styles/slash-characters.css)
        style={{ border: borderDefault, boxShadow: shadowDefault, '--rc': color } as CSSProperties}
        onMouseEnter={e => {
          e.currentTarget.style.border = borderHover
          e.currentTarget.style.boxShadow = shadowHover
        }}
        onMouseLeave={e => {
          e.currentTarget.style.border = borderDefault
          e.currentTarget.style.boxShadow = shadowDefault
        }}
      >
        {/* Art */}
        {character.portrait_url ? (
          <img
            src={character.portrait_url}
            alt={character.name}
            className="absolute inset-0 w-full h-full object-cover"
            style={{
              objectPosition: character.portrait_pos || '50% 20%',
              transform: `scale(${character.portrait_zoom ?? 1})`,
              transformOrigin: character.portrait_pos || '50% 20%',
              transition: 'transform 0.5s ease',
            }}
            loading="lazy"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{ background: `linear-gradient(180deg,${color}12 0%,#0D0D14 100%)` }}
          />
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />

        {/* Tendency icon — center-bottom area */}
        {tendencyIcon && (
          <div
            className="absolute left-1/2 -translate-x-1/2 w-8 h-8 opacity-30 group-hover:opacity-50 transition-opacity"
            style={{ bottom: '52px' }}
          >
            <img src={tendencyIcon} alt={character.job_class} className="w-full h-full object-contain" />
          </div>
        )}

        {/* Core DMG indicator — top right */}
        {hasCoreDMG && (
          <div className="absolute top-2 right-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{
                background: 'radial-gradient(circle, #FFD700 0%, #F97316 70%)',
                boxShadow: '0 0 7px 3px rgba(251,146,60,0.75)',
              }}
            />
          </div>
        )}

        {/* Badges — top left */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {isCN && (
            <span className="text-[8px] font-bold bg-ptn-red text-white slash-flag px-1.5 py-0.5 rounded tracking-wider leading-none uppercase">
              CN Exclusive
            </span>
          )}
          {unreleased && !isCN && (
            <span className="text-[8px] font-bold bg-black/70 text-ptn-muted border border-ptn-border slash-flag px-1.5 py-0.5 rounded tracking-wider leading-none uppercase">
              Unreleased
            </span>
          )}
          {charIsNew && !unreleased && !isCN && (
            <span className="text-[8px] font-bold bg-blue-600 text-white slash-flag px-1.5 py-0.5 rounded tracking-wider leading-none uppercase">
              New
            </span>
          )}
          {character.is_limited && !isCN && (
            <span className="text-[8px] font-bold border text-ptn-gold border-ptn-gold/40 bg-ptn-gold/10 slash-flag px-1.5 py-0.5 rounded tracking-wider leading-none uppercase">
              Limited
            </span>
          )}
          {hasReforge && (
            <span className="text-[8px] font-bold border text-rose-300 border-rose-400/50 bg-rose-500/20 slash-flag px-1.5 py-0.5 rounded tracking-wider leading-none uppercase">
              Reforge
            </span>
          )}
        </div>

        {/* Bottom info */}
        <div className="absolute bottom-0 left-0 right-0 pl-2 pr-7 pb-1.5 pt-8">
          <p className="slash-cc-name font-heading font-bold text-white text-sm leading-tight drop-shadow truncate">
            {character.name}
          </p>
          <p className="text-[10px] mt-0.5 truncate" style={{ color: `${color}99` }}>
            {mbccId}
          </p>
        </div>

        {/* Bottom rarity line */}
        <div
          className="absolute bottom-0 left-0 right-0 h-[2px]"
          style={{ background: color, opacity: 0.5 }}
        />
      </div>
    </Link>
    <FavoriteButton active={favorite} onToggle={onToggleFavorite} size={14} className="absolute bottom-1 right-0.5 z-10" />
    </div>
  )
}
