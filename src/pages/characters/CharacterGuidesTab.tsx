import { useCallback, useEffect, useState } from 'react'
import { PenLine } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../components/ui/Toast'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { GuideView, type GuideWithAuthor, type TeamMate } from '../../components/guides/GuideView'
import { GuideEditor } from '../../components/guides/GuideEditor'
import {
  blankDraft, draftFromGuide,
  type GuideDraft, type EcbOption, type CharOption,
} from '../../components/guides/guideDraft'
import type { CharacterSkill, ReforgeData, ReforgeGuideBuild, ShackleBreak } from '../../types/models'
import { toGuideBuild } from '../../lib/reforge'
import { useExAnchorOptions } from '../../hooks/useExAnchorOptions'
import { cn, formatRelativeTime } from '../../lib/utils'
import { describeWriteError } from '../../lib/moderation'

export function CharacterGuidesTab({ characterId, skills, shackles, reforge = null, jobClass = '', onOpenReforge, onCountChange }: {
  characterId: string
  skills: CharacterSkill[]
  shackles: ShackleBreak[]
  reforge?: ReforgeData | null
  jobClass?: string
  onOpenReforge?: (build: ReforgeGuideBuild) => void
  /** จำนวนไกด์หลังโหลด/บันทึก/ลบ — ใช้ทำตัวเลขบนปุ่มสลับแหล่งไกด์ */
  onCountChange?: (count: number) => void
}) {
  const exOptions = useExAnchorOptions(jobClass, !!reforge)
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()

  const [allGuides, setGuides] = useState<GuideWithAuthor[]>([])
  // แท็บนี้เป็นไกด์ของทีมงาน — ไกด์ที่ผู้เล่นคนอื่นเขียนไว้ให้แอดมินเห็นคนเดียว
  const guides = isAdmin ? allGuides : allGuides.filter(g => g.author?.role === 'admin')
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<GuideDraft>(blankDraft())
  const [saving, setSaving] = useState(false)

  // ตัวเลือกที่ใช้ในตัวแก้ไข + ใช้แปลง id เป็นชื่อตอนแสดงผล
  const [ecbOptions, setEcbOptions] = useState<EcbOption[]>([])
  const [charOptions, setCharOptions] = useState<CharOption[]>([])
  const [teamInfo, setTeamInfo] = useState<Record<string, TeamMate>>({})

  // bump เพื่อสั่งโหลดใหม่หลังบันทึก/ลบ — เลี่ยงการเรียก setState แบบ sync ใน effect
  const [reloadKey, setReloadKey] = useState(0)
  const reload = useCallback(() => setReloadKey(k => k + 1), [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const { data, error } = await supabase
        .from('character_guides')
        .select('*, author:profiles(id, username, display_name, avatar_url, role)')
        .eq('character_id', characterId)
        .order('updated_at', { ascending: false })
      if (cancelled) return
      if (error) {
        // อย่าโยน error ดิบของ Postgres ใส่หน้าคนอ่าน — เก็บไว้ใน console พอ
        console.error('โหลดไกด์ไม่สำเร็จ:', error)
        setLoadError('โหลดไกด์ไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง')
        setLoading(false)
        return
      }
      setLoadError(null)
      const rows = (data || []) as unknown as GuideWithAuthor[]
      setGuides(rows)
      setSelectedId(prev => (prev && rows.some(g => g.id === prev)) ? prev : rows[0]?.id ?? null)
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [characterId, reloadKey])

  useEffect(() => {
    if (!loading && !loadError) onCountChange?.(guides.length)
  }, [guides.length, loading, loadError, onCountChange])

  // ตัวเลือก Crimebrand / ตัวละคร โหลดครั้งเดียว
  useEffect(() => {
    supabase.from('crimebrands').select('id,name').order('release_order', { ascending: false })
      .then(({ data }) => setEcbOptions((data || []) as EcbOption[]))
    supabase.from('characters').select('id,name,slug,portrait_url').order('name')
      .then(({ data }) => {
        const rows = (data || []) as (CharOption & { slug: string })[]
        setCharOptions(rows)
        setTeamInfo(Object.fromEntries(rows.map(c => [c.id, c as TeamMate])))
      })
  }, [])

  const selected = guides.find(g => g.id === selectedId) ?? guides[0] ?? null

  const openCreate = () => {
    setEditingId(null)
    setDraft(blankDraft())
    setEditorOpen(true)
  }

  const openEdit = (g: GuideWithAuthor) => {
    setEditingId(g.id)
    setDraft(draftFromGuide(g))
    setEditorOpen(true)
  }

  const handleSave = async () => {
    if (!user) return
    if (!draft.title.trim()) { toast('กรุณาตั้งชื่อไกด์', 'error'); return }
    const sections = draft.sections.filter(s => s.heading.trim() || s.body.trim())
    if (sections.length === 0) { toast('เขียนเนื้อหาอย่างน้อย 1 หัวข้อ', 'error'); return }

    setSaving(true)
    const payload = {
      character_id: characterId,
      author_id: user.id,
      title: draft.title.trim(),
      patch_version: draft.patch_version.trim() || null,
      tags: draft.tags,
      skill_priority: draft.skill_priority,
      level_from: draft.level_from.trim() || null,
      level_to: draft.level_to.trim() || null,
      notable_shackles: draft.notable_shackles,
      recommended_ecb_id: draft.recommended_ecb_id || null,
      recommended_team: draft.recommended_team,
      // ตัวละครไม่มี Reforge (แล้ว) = ไม่แตะ build เดิมในไกด์
      ...(reforge ? { reforge_build: toGuideBuild(draft.reforge_nodes, draft.reforge_ex || null) } : {}),
      sections,
      updated_at: new Date().toISOString(),
    }

    const res = editingId
      ? await supabase.from('character_guides').update(payload).eq('id', editingId)
      : await supabase.from('character_guides').insert(payload)

    setSaving(false)
    if (res.error) { toast(describeWriteError(res.error, 'บันทึกไม่สำเร็จ'), 'error'); return }
    toast(editingId ? 'อัปเดตไกด์แล้ว' : 'เผยแพร่ไกด์แล้ว', 'success')
    setEditorOpen(false)
    reload()
  }

  const handleDelete = async (g: GuideWithAuthor) => {
    if (!confirm(`ลบไกด์ "${g.title}"?`)) return
    const { error } = await supabase.from('character_guides').delete().eq('id', g.id)
    if (error) { toast('ลบไม่สำเร็จ: ' + error.message, 'error'); return }
    toast('ลบไกด์แล้ว', 'success')
    setGuides(prev => prev.filter(x => x.id !== g.id))
    if (selectedId === g.id) setSelectedId(null)
  }

  if (loading) {
    return <div className="flex justify-center py-12"><Spinner /></div>
  }

  const others = guides.filter(g => g.id !== selected?.id)

  return (
    <div className="space-y-4">
      {/* แถบหัว — แอดมินเขียนไกด์จากตรงนี้ */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ptn-border bg-ptn-surface px-4 py-3">
        <div>
          <p className="font-heading font-bold text-ptn-text">ไกด์จากทีมงาน</p>
          <p className="text-xs text-ptn-muted">
            {guides.length > 0
              ? `มี ${guides.length} ไกด์`
              : 'ยังไม่มีไกด์สำหรับตัวละครนี้'}
          </p>
        </div>
        {isAdmin && <Button size="sm" onClick={openCreate}><PenLine size={14} /> เขียนไกด์</Button>}
      </div>

      {loadError && (
        <Card className="border-amber-500/30 bg-amber-500/5 p-4 text-center text-sm text-amber-400">
          {loadError}
        </Card>
      )}

      {selected && (
        <GuideView
          guide={selected}
          skills={skills}
          shackles={shackles}
          ecbName={ecbOptions.find(c => c.id === selected.recommended_ecb_id)?.name ?? null}
          team={selected.recommended_team.map(id => teamInfo[id]).filter(Boolean)}
          canEdit={isAdmin}
          onEdit={() => openEdit(selected)}
          onDelete={() => handleDelete(selected)}
          reforge={reforge}
          exOptions={exOptions}
          onOpenReforge={onOpenReforge}
        />
      )}

      {/* ไกด์อื่น ๆ — คลิกเพื่อสลับมาอ่าน */}
      {others.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-ptn-muted">
            ไกด์อื่นของตัวละครนี้ ({others.length})
          </p>
          <div className="space-y-2">
            {others.map(g => (
              <button
                key={g.id}
                onClick={() => setSelectedId(g.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg border border-ptn-border bg-ptn-surface px-3 py-2.5 text-left',
                  'transition-colors hover:border-ptn-red/40 hover:bg-ptn-elevated',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ptn-text">{g.title}</span>
                  <span className="block truncate text-xs text-ptn-muted">
                    โดย {g.author?.display_name || g.author?.username || 'ไม่ทราบ'} · {formatRelativeTime(g.updated_at)}
                    {g.patch_version ? ` · แพตช์ ${g.patch_version}` : ''}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <GuideEditor
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        draft={draft}
        setDraft={setDraft}
        onSave={handleSave}
        saving={saving}
        editing={!!editingId}
        skills={skills}
        shackles={shackles}
        ecbOptions={ecbOptions}
        charOptions={charOptions}
        reforge={reforge}
        exOptions={exOptions}
      />
    </div>
  )
}
