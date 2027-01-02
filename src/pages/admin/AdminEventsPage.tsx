import { useEffect, useState, useRef } from 'react'
import { Plus, Edit2, Trash2, ToggleLeft, ToggleRight, Star, Search, X, Camera } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import type { GameEvent } from '../../types'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Textarea } from '../../components/ui/Textarea'
import { Badge } from '../../components/ui/Badge'
import { Modal } from '../../components/ui/Modal'
import { Card } from '../../components/ui/Card'
import { PageLoader } from '../../components/ui/Spinner'
import { ImageUpload } from '../../components/ui/ImageUpload'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { formatDate } from '../../lib/utils'
import { PERMANENT_EVENT_TYPES } from '../../lib/constants'
import { isPool } from '../../lib/eventBoard'
import { fromDateTimeInput, toDateTimeInput } from '../../lib/datetime'

type CharOption = { id: string; name: string; portrait_url: string | null }

type EventForm = {
  title: string; subtitle: string; description: string; event_type: GameEvent['event_type']
  banner_url: string; start_date: string; end_date: string; is_active: boolean
  image_position: string; featured_character_ids: string[]
  featured_character_images: Record<string, string>
}

const defaultForm: EventForm = {
  title: '', subtitle: '', description: '', event_type: 'story',
  banner_url: '', start_date: '', end_date: '', is_active: true,
  image_position: '50% 50%', featured_character_ids: [],
  featured_character_images: {},
}

// 3×3 position picker
const POSITIONS = [
  ['0% 0%',   '50% 0%',   '100% 0%'  ],
  ['0% 50%',  '50% 50%',  '100% 50%' ],
  ['0% 100%', '50% 100%', '100% 100%'],
]
const POSITION_LABELS: Record<string, string> = {
  '0% 0%':'↖', '50% 0%':'↑', '100% 0%':'↗',
  '0% 50%':'←', '50% 50%':'●', '100% 50%':'→',
  '0% 100%':'↙', '50% 100%':'↓', '100% 100%':'↘',
}

function ImagePositionPicker({ position, onChange, previewUrl }: {
  position: string
  onChange: (pos: string) => void
  previewUrl?: string
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-ptn-muted mb-1.5">ตำแหน่งโฟกัสภาพ</label>
      <div className="flex gap-4 items-start">
        <div className="grid grid-cols-3 gap-1">
          {POSITIONS.flat().map(pos => (
            <button
              key={pos}
              type="button"
              title={pos}
              onClick={() => onChange(pos)}
              className={`w-9 h-9 rounded text-sm font-bold transition-all border ${
                position === pos
                  ? 'border-ptn-cyan bg-ptn-cyan/20 text-ptn-cyan'
                  : 'border-ptn-border text-ptn-muted hover:border-ptn-muted hover:text-ptn-text'
              }`}
            >
              {POSITION_LABELS[pos]}
            </button>
          ))}
        </div>
        {previewUrl && (
          <div className="flex-1 h-[108px] rounded overflow-hidden border border-ptn-border">
            <img
              src={previewUrl}
              alt="preview"
              className="w-full h-full object-cover transition-all"
              style={{ objectPosition: position }}
            />
          </div>
        )}
        {!previewUrl && (
          <div className="flex-1 h-[108px] rounded border border-dashed border-ptn-border flex items-center justify-center text-xs text-ptn-disabled">
            อัปโหลดรูปเพื่อดูตัวอย่าง
          </div>
        )}
      </div>
    </div>
  )
}

function CharEventImgBtn({ charId, charPortrait, customImg, onUpload, onClear }: {
  charId: string
  charPortrait: string | null
  customImg: string | null
  onUpload: (url: string) => void
  onClear: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()
  const [uploading, setUploading] = useState(false)
  const displayImg = customImg || charPortrait

  const handleFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) { toast('ไฟล์ใหญ่เกินไป (สูงสุด 5MB)', 'error'); return }
    setUploading(true)
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `char_event_${charId}_${Date.now()}.${ext}`
    const { data, error } = await supabase.storage.from('events').upload(path, file, { upsert: true, contentType: file.type })
    if (error) { toast('อัปโหลดล้มเหลว', 'error'); setUploading(false); return }
    const { data: { publicUrl } } = supabase.storage.from('events').getPublicUrl(data.path)
    onUpload(publicUrl)
    setUploading(false)
  }

  return (
    <div className="relative group/cimg shrink-0">
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }} />
      <button
        type="button"
        title={customImg ? 'คลิกเพื่อเปลี่ยนรูป' : 'ตั้งรูปสำหรับอีเวนต์นี้'}
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className={`relative w-6 h-6 rounded overflow-hidden border transition-colors ${customImg ? 'border-ptn-cyan' : 'border-ptn-border hover:border-ptn-muted'} disabled:opacity-50`}
      >
        {displayImg
          ? <img src={displayImg} className="w-full h-full object-cover object-top" />
          : <div className="w-full h-full bg-ptn-surface flex items-center justify-center"><Camera size={10} className="text-ptn-disabled" /></div>
        }
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/cimg:opacity-100 transition-opacity">
          <Camera size={10} className="text-white" />
        </div>
      </button>
      {customImg && (
        <button
          type="button"
          title="ล้างรูปอีเวนต์"
          onClick={onClear}
          className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-ptn-red rounded-full flex items-center justify-center opacity-0 group-hover/cimg:opacity-100 transition-opacity z-10"
        >
          <X size={8} className="text-white" />
        </button>
      )}
    </div>
  )
}

export function AdminEventsPage() {
  const {} = useAuth()
  const { toast } = useToast()
  const [events, setEvents] = useState<GameEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<GameEvent | null>(null)
  const [form, setForm] = useState<EventForm>(defaultForm)
  const [saving, setSaving] = useState(false)
  const [allChars, setAllChars] = useState<CharOption[]>([])
  const [charSearch, setCharSearch] = useState('')

  // ประเภทที่อยู่ในเกมถาวร — ไม่บังคับกรอกวัน
  const isPermanent = PERMANENT_EVENT_TYPES.includes(form.event_type)

  useEffect(() => { fetchEvents() }, [])

  useEffect(() => {
    if (modalOpen && allChars.length === 0) {
      supabase.from('characters').select('id,name,portrait_url').order('name')
        .then(({ data }) => setAllChars(data || []))
    }
  }, [modalOpen])

  const fetchEvents = async () => {
    const { data } = await supabase.from('events').select('*').order('start_date', { ascending: false })
    setEvents(data || [])
    setLoading(false)
  }

  const openCreate = () => {
    setEditingEvent(null)
    setForm(defaultForm)
    setModalOpen(true)
  }

  const openEdit = (ev: GameEvent) => {
    setEditingEvent(ev)
    setForm({
      title: ev.title, subtitle: ev.subtitle || '', description: ev.description || '', event_type: ev.event_type,
      banner_url: ev.banner_url || '', start_date: toDateTimeInput(ev.start_date),
      end_date: toDateTimeInput(ev.end_date), is_active: ev.is_active,
      image_position: ev.image_position || '50% 50%',
      featured_character_ids: (ev.featured_character_ids as string[]) || [],
      featured_character_images: (ev.featured_character_images as Record<string, string>) || {},
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast('กรุณากรอกชื่ออีเวนต์', 'error'); return
    }
    // อีเวนต์ถาวรกรอกวันหรือไม่กรอกก็ได้ ที่เหลือยังต้องกรอกครบเหมือนเดิม
    if (!isPermanent && (!form.start_date || !form.end_date)) {
      toast('กรุณากรอกวันเริ่มต้นและวันสิ้นสุด', 'error'); return
    }
    setSaving(true)
    const payload = {
      title: form.title.trim(), subtitle: form.subtitle.trim() || null,
      description: form.description.trim() || null,
      event_type: form.event_type, banner_url: form.banner_url.trim() || null,
      start_date: fromDateTimeInput(form.start_date),
      end_date: fromDateTimeInput(form.end_date),
      is_active: form.is_active,
      image_position: form.image_position,
      featured_character_ids: form.featured_character_ids,
      featured_character_images: Object.keys(form.featured_character_images).length > 0 ? form.featured_character_images : null,
    }
    let error
    if (editingEvent) {
      const res = await supabase.from('events').update(payload as never).eq('id', editingEvent.id)
      error = res.error
      if (!error) setEvents(prev => prev.map(e => e.id === editingEvent.id ? { ...e, ...payload } : e))
    } else {
      const res = await supabase.from('events').insert(payload as never).select().single()
      error = res.error
      if (!error && res.data) setEvents(prev => [res.data as unknown as GameEvent, ...prev])
    }
    setSaving(false)
    if (error) toast('เกิดข้อผิดพลาด: ' + error.message, 'error')
    else { toast('บันทึกสำเร็จ', 'success'); setModalOpen(false) }
  }

  const handleDelete = async (ev: GameEvent) => {
    if (!confirm(`ยืนยันการลบอีเวนต์ "${ev.title}"?`)) return
    const { error } = await supabase.from('events').delete().eq('id', ev.id)
    if (!error) { setEvents(prev => prev.filter(e => e.id !== ev.id)); toast('ลบสำเร็จ', 'success') }
    else toast('เกิดข้อผิดพลาด', 'error')
  }

  const toggleActive = async (ev: GameEvent) => {
    const { error } = await supabase.from('events').update({ is_active: !ev.is_active } as never).eq('id', ev.id)
    if (!error) setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, is_active: !e.is_active } : e))
  }

  // อีเวนต์ขึ้นสไลด์ใหญ่เอง ดาวดันให้ขึ้นก่อน · ตู้กาชาขึ้นเฉพาะที่ติดดาว
  const starHint = (ev: GameEvent) => {
    if (isPool(ev)) return ev.is_featured ? 'เอาตู้นี้ออกจากสไลด์ใหญ่' : 'เอาตู้นี้ขึ้นสไลด์ใหญ่'
    return ev.is_featured ? 'เลิกดันขึ้นก่อน' : 'ดันขึ้นก่อนบนหน้าแรก'
  }
  const toggleFeatured = async (ev: GameEvent) => {
    const next = !ev.is_featured
    const { error } = await supabase.from('events').update({ is_featured: next } as never).eq('id', ev.id)
    if (error) { toast(error.message, 'error'); return }
    setEvents(prev => prev.map(e => e.id === ev.id ? { ...e, is_featured: next } : e))
    toast(next ? 'ติดดาวแล้ว' : 'เอาดาวออกแล้ว', 'success')
  }

  const set = (field: keyof EventForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(prev => ({ ...prev, [field]: e.target.value }))

  if (loading) return <PageLoader />

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-ptn-text">จัดการอีเวนต์</h1>
          <p className="text-sm text-ptn-muted mt-1">
            อีเวนต์ที่ใช้งานอยู่ขึ้นสไลด์ใหญ่หน้าแรกเอง ติดดาวเพื่อดันขึ้นก่อน ส่วนตู้กาชาขึ้นเฉพาะตู้ที่ติดดาว
            {' '}(ตอนนี้ติดไว้ {events.filter(e => e.is_featured).length} อัน)
          </p>
        </div>
        <Button onClick={openCreate} size="sm"><Plus size={14} /> เพิ่มอีเวนต์</Button>
      </div>

      <div className="space-y-3">
        {events.length === 0 && (
          <Card className="p-8 text-center text-ptn-muted">ยังไม่มีอีเวนต์</Card>
        )}
        {events.map(ev => (
          <Card key={ev.id} className="p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <Badge variant="event" value={ev.event_type} />
                  <span className={`text-xs px-1.5 py-0.5 rounded ${ev.is_active ? 'text-green-400 bg-green-500/10' : 'text-ptn-disabled bg-ptn-elevated'}`}>
                    {ev.is_active ? 'ใช้งาน' : 'ปิดใช้งาน'}
                  </span>
                  {ev.is_featured && (
                    <span className="flex items-center gap-1 text-xs text-ptn-gold bg-ptn-gold/10 px-1.5 py-0.5 rounded">
                      <Star size={10} className="fill-ptn-gold" /> {isPool(ev) ? 'ขึ้นสไลด์ใหญ่' : 'ดันขึ้นก่อน'}
                    </span>
                  )}
                </div>
                <h3 className="font-medium text-ptn-text">{ev.title}</h3>
                {ev.description && <p className="text-xs text-ptn-muted mt-0.5 line-clamp-1">{ev.description}</p>}
                <div className="flex items-center gap-3 text-xs text-ptn-muted mt-1">
                  <span>
                    {ev.end_date
                      ? <>
                          {ev.start_date ? formatDate(ev.start_date, { month: 'short', day: 'numeric' }) : '—'}
                          {' — '}
                          {formatDate(ev.end_date, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </>
                      : <span className="text-ptn-cyan">ถาวร · ไม่มีกำหนดสิ้นสุด</span>}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleFeatured(ev)}
                  title={starHint(ev)}
                  aria-label={starHint(ev)}
                  className={`p-1 transition-colors ${ev.is_featured ? 'text-ptn-gold' : 'text-ptn-disabled hover:text-ptn-gold'}`}
                >
                  <Star size={15} className={ev.is_featured ? 'fill-ptn-gold' : ''} />
                </button>
                <button onClick={() => toggleActive(ev)} className="text-ptn-muted hover:text-ptn-text">
                  {ev.is_active ? <ToggleRight size={20} className="text-green-400" /> : <ToggleLeft size={20} />}
                </button>
                <Button size="sm" variant="ghost" onClick={() => openEdit(ev)}><Edit2 size={13} /></Button>
                <Button size="sm" variant="danger" onClick={() => handleDelete(ev)}><Trash2 size={13} /></Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingEvent ? 'แก้ไขอีเวนต์' : 'เพิ่มอีเวนต์ใหม่'} size="lg">
        <div className="space-y-4">
          <Input label="ชื่ออีเวนต์" value={form.title} onChange={set('title')} placeholder="เช่น JASMINE &amp; HESTIA" />
          <Input label="ชื่อตัวละคร / Subtitle (แสดงบนซ้ายการ์ด)" value={form.subtitle} onChange={set('subtitle')} placeholder="เช่น Jasmine, Hestia" />
          <Select label="ประเภทอีเวนต์" value={form.event_type} onChange={set('event_type')}>
            <optgroup label="── ตู้กาชา / Banner ──">
              <option value="gacha_new">ตู้กาชาใหม่</option>
              <option value="gacha_new_limited">ตู้กาชาใหม่ลิมิตเต็ต</option>
              <option value="gacha_rerun">ตู้กาชารีรัน</option>
              <option value="gacha_rerun_limited">ตู้กาชารีรันลิมิตเต็ต</option>
            </optgroup>
            <optgroup label="── อีเวนต์ ──">
              <option value="event_new">อีเวนต์ใหม่</option>
              <option value="event_rerun">อีเวนต์รีรัน</option>
              <option value="event_collab">อีเวนต์คอลแลบ</option>
            </optgroup>
            <optgroup label="── เนื้อเรื่อง ──">
              <option value="story_new">เนื้อเรื่องใหม่</option>
              <option value="story_eternal">เนื้อเรื่อง Eternal Nightmare</option>
            </optgroup>
            <optgroup label="── อื่นๆ ──">
              <option value="maintenance">บำรุงรักษา</option>
              <option value="other">อื่นๆ</option>
            </optgroup>
          </Select>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label={isPermanent ? 'วันเริ่มต้น (ไม่บังคับ)' : 'วันเริ่มต้น'}
              type="datetime-local" value={form.start_date} onChange={set('start_date')}
            />
            <Input
              label={isPermanent ? 'วันสิ้นสุด (ไม่บังคับ)' : 'วันสิ้นสุด'}
              type="datetime-local" value={form.end_date} onChange={set('end_date')}
            />
          </div>
          {isPermanent && (
            <p className="-mt-2 text-xs text-ptn-muted">
              ประเภทนี้อยู่ในเกมถาวร เว้นว่างไว้ได้ทั้งคู่ — เว้นวันสิ้นสุดแล้วการ์ดจะขึ้นป้าย
              <span className="text-ptn-cyan"> ถาวร </span>
              แทนนาฬิกานับถอยหลัง และจะค้างอยู่ในรายการ “กำลังดำเนินอยู่” ตลอด
            </p>
          )}
          <ImageUpload
            bucket="events"
            label="รูปแบนเนอร์"
            currentUrl={form.banner_url || null}
            aspectRatio="banner"
            onUpload={url => setForm(prev => ({ ...prev, banner_url: url }))}
          />
          <ImagePositionPicker
            position={form.image_position}
            onChange={pos => setForm(prev => ({ ...prev, image_position: pos }))}
            previewUrl={form.banner_url || undefined}
          />
          <Textarea label="คำอธิบาย" value={form.description} onChange={set('description')} placeholder="รายละเอียดอีเวนต์..." rows={3} />
          {/* ตู้กาชา = ทุกคนในตู้ · อีเวนต์ = ตัวเด่นที่ใช้ภาพและปุ่มบนสไลด์ใหญ่ */}
          {form.event_type !== 'maintenance' && <div>
            <p className="text-sm font-medium text-ptn-text mb-1">ตัวละครที่แนะนำในอีเวนต์</p>
            <p className="text-xs text-ptn-muted mb-2">ตู้กาชา: เลือกทุกคนในตู้ ตัวเด่นแรงก์ S ก่อน · อีเวนต์: เลือกตัวเด่น 1 คน ใช้เป็นภาพและปุ่มบนสไลด์ใหญ่หน้าแรก</p>
            {form.featured_character_ids.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {form.featured_character_ids.map(id => {
                  const c = allChars.find(ch => ch.id === id)
                  if (!c) return null
                  return (
                    <div key={id} className="flex items-center gap-1.5 bg-ptn-elevated border border-ptn-border rounded px-2 py-1">
                      <CharEventImgBtn
                        charId={id}
                        charPortrait={c.portrait_url}
                        customImg={form.featured_character_images[id] || null}
                        onUpload={url => setForm(prev => ({ ...prev, featured_character_images: { ...prev.featured_character_images, [id]: url } }))}
                        onClear={() => setForm(prev => {
                          const imgs = { ...prev.featured_character_images }
                          delete imgs[id]
                          return { ...prev, featured_character_images: imgs }
                        })}
                      />
                      <span className="text-xs text-ptn-text">{c.name}</span>
                      <button type="button" onClick={() => setForm(prev => {
                        const imgs = { ...prev.featured_character_images }
                        delete imgs[id]
                        return { ...prev, featured_character_ids: prev.featured_character_ids.filter(i => i !== id), featured_character_images: imgs }
                      })}>
                        <X size={11} className="text-ptn-disabled hover:text-ptn-red" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
            <div className="flex items-center gap-2 px-2 py-1.5 rounded bg-ptn-elevated border border-ptn-border mb-2">
              <Search size={12} className="text-ptn-disabled shrink-0" />
              <input
                value={charSearch}
                onChange={e => setCharSearch(e.target.value)}
                placeholder="ค้นหาตัวละคร..."
                className="flex-1 bg-transparent text-sm text-ptn-text placeholder-ptn-disabled outline-none"
              />
            </div>
            <div className="grid grid-cols-5 gap-1.5 max-h-36 overflow-y-auto p-1 bg-ptn-elevated rounded border border-ptn-border">
              {allChars
                .filter(c => !charSearch || c.name.toLowerCase().includes(charSearch.toLowerCase()))
                .map(c => {
                  const selected = form.featured_character_ids.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setForm(prev => ({
                        ...prev,
                        featured_character_ids: selected
                          ? prev.featured_character_ids.filter(id => id !== c.id)
                          : [...prev.featured_character_ids, c.id],
                      }))}
                      className={`flex flex-col items-center gap-0.5 p-1 rounded transition-all border ${selected ? 'border-ptn-cyan bg-ptn-cyan/15' : 'border-transparent hover:border-ptn-border hover:bg-ptn-surface'}`}
                    >
                      {c.portrait_url
                        ? <img src={c.portrait_url} className="w-10 h-10 rounded object-cover object-top" />
                        : <div className="w-10 h-10 rounded bg-ptn-surface flex items-center justify-center text-xs text-ptn-disabled">{c.name[0]}</div>
                      }
                      <span className="text-[10px] text-ptn-muted truncate w-full text-center">{c.name}</span>
                    </button>
                  )
                })}
            </div>
          </div>}

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.is_active} onChange={e => setForm(prev => ({...prev, is_active: e.target.checked}))} className="accent-ptn-red" />
            <span className="text-sm text-ptn-text">ใช้งาน (แสดงบนหน้าแรก)</span>
          </label>
          <div className="flex gap-3 pt-2">
            <Button onClick={handleSave} loading={saving}>{editingEvent ? 'บันทึก' : 'เพิ่มอีเวนต์'}</Button>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>ยกเลิก</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
