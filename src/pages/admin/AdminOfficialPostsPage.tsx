import { useCallback, useEffect, useState } from 'react'
import { Edit2, ExternalLink, Plus, Trash2, X } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { PageLoader } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { shortDate } from '../../lib/eventBoard'
import { newestFirst, parsePostLink, postTime, postUrl, POST_SUMMARY_MAX } from '../../lib/officialPosts'
import { supabase } from '../../lib/supabase'
import { loadHome } from '../home/homeData'
import type { OfficialPostRow } from '../../types'

const UNIQUE_VIOLATION = '23505'

interface PostForm { editing: string | null; link: string; summary: string; characterId: string }
const EMPTY_FORM: PostForm = { editing: null, link: '', summary: '', characterId: '' }

type CharacterOption = { id: string; name: string }

/** แอดมิน → โพสต์จาก X ทางการที่ขึ้นหน้าแรก (หน้าแรกโชว์ 5 โพสต์ล่าสุด) */
export function AdminOfficialPostsPage() {
  const { profile } = useAuth()
  const { toast } = useToast()
  const [posts, setPosts] = useState<OfficialPostRow[]>([])
  const [characters, setCharacters] = useState<CharacterOption[]>([])
  const [form, setForm] = useState<PostForm>(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [round, setRound] = useState(0)
  const reload = useCallback(() => { loadHome.clear(); setRound(r => r + 1) }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [postRows, characterRows] = await Promise.all([
        supabase.from('official_posts').select('*'),
        supabase.from('characters').select('id, name').order('name'),
      ])
      if (cancelled) return
      setLoadFailed(postRows.error !== null || characterRows.error !== null)
      setPosts(newestFirst(postRows.data ?? []))
      setCharacters(characterRows.data ?? [])
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [round])

  const log = async (action: string) => {
    if (!profile) return
    const { error } = await supabase.from('admin_logs').insert({ admin_id: profile.id, action, target_table: 'official_posts', target_id: null } as never)
    if (error) console.error('บันทึกประวัติแอดมินไม่สำเร็จ', error)
  }

  const save = async () => {
    const link = parsePostLink(form.link)
    if ('error' in link) { toast(link.error, 'error'); return }
    const summary = form.summary.trim()
    if (!summary) { toast('ใส่สรุปภาษาไทยก่อน', 'error'); return }
    const row = { id: link.id, summary, character_id: form.characterId || null }
    setSaving(true)
    const { error } = form.editing
      ? await supabase.from('official_posts').update(row).eq('id', form.editing)
      : await supabase.from('official_posts').insert(row)
    setSaving(false)
    if (error) { toast(error.code === UNIQUE_VIOLATION ? 'มีโพสต์นี้อยู่แล้ว' : `บันทึกไม่สำเร็จ: ${error.message}`, 'error'); return }
    await log(`${form.editing ? 'แก้' : 'เพิ่ม'}โพสต์ X: ${link.id}`)
    toast('บันทึกแล้ว', 'success')
    setForm(EMPTY_FORM)
    reload()
  }

  const toggle = async (post: OfficialPostRow) => {
    const { error } = await supabase.from('official_posts').update({ is_active: !post.is_active }).eq('id', post.id)
    if (error) { toast(`เปลี่ยนไม่สำเร็จ: ${error.message}`, 'error'); return }
    reload()
  }

  const remove = async (post: OfficialPostRow) => {
    if (!confirm(`ลบโพสต์นี้ออกจากหน้าแรก?\n${post.summary}`)) return
    const { error } = await supabase.from('official_posts').delete().eq('id', post.id)
    if (error) { toast(`ลบไม่สำเร็จ: ${error.message}`, 'error'); return }
    await log(`ลบโพสต์ X: ${post.id}`)
    if (form.editing === post.id) setForm(EMPTY_FORM)
    toast('ลบแล้ว', 'success')
    reload()
  }

  if (loading) return <PageLoader />

  const nameOf = new Map(characters.map(c => [c.id, c.name]))
  return (
    <div>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-ptn-text">โพสต์ X ทางการ</h1>
        <p className="text-sm text-ptn-muted">วางลิงก์โพสต์ของ @PathtoNowhereEN แล้วเขียนสรุปไทยสั้น ๆ วันที่ขึ้นให้เอง หน้าแรกแสดง 5 โพสต์ล่าสุด</p>
      </div>
      {loadFailed && <Card className="mb-4 p-4 text-sm text-red-400">โหลดข้อมูลไม่สำเร็จ ลองรีเฟรชหน้านี้อีกครั้ง</Card>}

      <Card className="mb-4 p-4">
        <h2 className="mb-3 font-heading text-lg font-bold text-ptn-text">{form.editing ? 'แก้ไขโพสต์' : 'เพิ่มโพสต์'}</h2>
        <div className="grid gap-3">
          <Input label="ลิงก์โพสต์" value={form.link} placeholder="https://x.com/PathtoNowhereEN/status/..." onChange={e => setForm(f => ({ ...f, link: e.target.value }))} />
          <Input label="สรุปภาษาไทย" value={form.summary} maxLength={POST_SUMMARY_MAX} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} />
          <Select label="ตัวละครที่เกี่ยวข้อง (ไม่บังคับ)" value={form.characterId} onChange={e => setForm(f => ({ ...f, characterId: e.target.value }))}>
            <option value="">ไม่ระบุ</option>
            {characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <div className="flex gap-2">
            <Button onClick={save} loading={saving} disabled={loadFailed}>{form.editing ? 'บันทึก' : <><Plus size={14} /> เพิ่ม</>}</Button>
            {form.editing && <Button variant="ghost" onClick={() => setForm(EMPTY_FORM)}><X size={14} /> ยกเลิก</Button>}
          </div>
        </div>
      </Card>

      <Card>
        {posts.length === 0 && <p className="p-8 text-center text-ptn-muted">ยังไม่มีโพสต์</p>}
        {posts.map(p => {
          const at = postTime(p.id)
          return (
            <div key={p.id} className={`flex items-start gap-3 border-b border-ptn-border p-3 text-sm last:border-0 ${p.is_active ? '' : 'opacity-60'}`}>
              <div className="min-w-0 flex-1">
                <p className="text-ptn-text">{p.summary}</p>
                <p className="mt-1 text-xs text-ptn-muted">
                  {[at !== null ? shortDate(at) : '', p.character_id ? nameOf.get(p.character_id) : ''].filter(Boolean).join(', ')}
                </p>
              </div>
              <button type="button" onClick={() => toggle(p)} className="rounded border border-ptn-border px-2 py-0.5 text-xs text-ptn-muted">{p.is_active ? 'แสดงอยู่' : 'ซ่อนอยู่'}</button>
              <a href={postUrl(p.id)} target="_blank" rel="noopener noreferrer" aria-label="เปิดโพสต์" className="p-1.5 text-ptn-muted hover:text-ptn-text"><ExternalLink size={14} /></a>
              <button type="button" aria-label="แก้ไข" onClick={() => setForm({ editing: p.id, link: postUrl(p.id), summary: p.summary, characterId: p.character_id ?? '' })} className="p-1.5 text-ptn-muted hover:text-ptn-text"><Edit2 size={14} /></button>
              <button type="button" aria-label="ลบ" onClick={() => remove(p)} className="p-1.5 text-ptn-muted hover:text-ptn-red"><Trash2 size={14} /></button>
            </div>
          )
        })}
      </Card>
    </div>
  )
}
