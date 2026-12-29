import { useEffect, useState } from 'react'
import { Edit2, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ImageUpload } from '../../components/ui/ImageUpload'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { OBTAIN_KEYS, OBTAIN_LABEL, parseSkins, skinFormError, skinName, sortSkins } from '../../lib/skins'
import type { CharacterSkin, SkinObtain } from '../../types/models'

const newSkin = (): CharacterSkin => ({
  id: `skin_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  name_cn: '', name_th: '', released_cn: null, obtain: 'shop', image_url: '',
})

/** แผงสกินของตัวละครหนึ่งตัว — โหลดคอลัมน์ skins เอง ผู้เรียกใส่ key={characterId} */
export function SkinsPanel({ characterId, characterName }: { characterId: string; characterName: string }) {
  const { profile } = useAuth()
  const { toast } = useToast()

  const [skins, setSkins] = useState<CharacterSkin[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [form, setForm] = useState<CharacterSkin | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    supabase.from('characters').select('skins').eq('id', characterId).single()
      .then(({ data, error }) => {
        if (cancelled) return
        // โหลดไม่ได้ต้องไม่ให้บันทึก ไม่งั้นรายการว่างจะทับของเดิม
        if (error) { setLoadError(error.message); return }
        const parsed = parseSkins(data.skins)
        // รายการที่อ่านไม่ผ่านจะหายถ้าบันทึกทับ จึงหยุดไว้ให้แก้ในฐานข้อมูลก่อน
        const hidden = (Array.isArray(data.skins) ? data.skins.length : 0) - parsed.length
        if (hidden > 0) setLoadError(`มี ${hidden} รายการที่ข้อมูลไม่ครบหรือรหัสซ้ำ ต้องแก้ในฐานข้อมูลก่อน`)
        else setSkins(parsed)
      })
    return () => { cancelled = true }
  }, [characterId])

  const persist = async (updated: CharacterSkin[], action: string) => {
    setSaving(true)
    const { error } = await supabase
      .from('characters')
      .update({ skins: updated, updated_at: new Date().toISOString() } as never)
      .eq('id', characterId)
    setSaving(false)
    if (error) { toast('บันทึกไม่สำเร็จ: ' + error.message, 'error'); return false }
    setSkins(updated)
    await supabase.from('admin_logs').insert({
      admin_id: profile!.id,
      action: `${action}: ${characterName}`,
      target_table: 'characters',
      target_id: characterId,
    } as never)
    return true
  }

  if (loadError) return <Card className="p-6 text-center text-ptn-muted">โหลดข้อมูลสกินไม่สำเร็จ: {loadError}</Card>
  if (!skins) return <div className="flex justify-center py-12"><Spinner /></div>

  const editing = form !== null && skins.some(s => s.id === form.id)
  const set = (patch: Partial<CharacterSkin>) => setForm(prev => (prev ? { ...prev, ...patch } : prev))

  const handleSave = async () => {
    if (!form) return
    const clean = { ...form, name_cn: form.name_cn.trim(), name_th: form.name_th.trim(), image_url: form.image_url.trim() }
    const problem = skinFormError(clean)
    if (problem) { toast(problem, 'error'); return }
    const next = editing ? skins.map(s => (s.id === clean.id ? clean : s)) : [...skins, clean]
    if (await persist(sortSkins(next), editing ? 'แก้ไขสกิน' : 'เพิ่มสกิน')) {
      toast('บันทึกสกินแล้ว', 'success')
      setForm(null)
    }
  }

  const handleDelete = async (skin: CharacterSkin) => {
    if (!confirm(`ลบสกิน "${skinName(skin)}" ออกจาก ${characterName}?`)) return
    if (await persist(skins.filter(s => s.id !== skin.id), 'ลบสกิน')) toast('ลบสกินแล้ว', 'success')
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm text-ptn-muted">{skins.length} ชุด ไม่นับชุดเริ่มต้น เรียงจากใหม่ไปเก่าให้เอง</p>
        <Button size="sm" onClick={() => setForm(newSkin())} disabled={saving}><Plus size={14} /> เพิ่มสกิน</Button>
      </div>

      {skins.length === 0 ? (
        <Card className="p-8 text-center text-ptn-muted">ยังไม่มีข้อมูลสกิน</Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {skins.map(s => (
            <li key={s.id}>
              <Card className="overflow-hidden">
                <img src={s.image_url} alt="" loading="lazy" className="aspect-[5/4] w-full bg-black/40 object-contain" />
                <div className="flex items-start gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ptn-text">{skinName(s)}</p>
                    <p className="text-sm text-ptn-muted">{s.name_cn}</p>
                    <p className="text-sm text-ptn-muted">{OBTAIN_LABEL[s.obtain]}{s.released_cn && `, ${s.released_cn}`}</p>
                  </div>
                  <Button size="sm" variant="ghost" aria-label={`แก้ไข ${skinName(s)}`} onClick={() => setForm(s)}><Edit2 size={13} /></Button>
                  <Button size="sm" variant="danger" aria-label={`ลบ ${skinName(s)}`} disabled={saving} onClick={() => handleDelete(s)}><Trash2 size={13} /></Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal open={form !== null} onClose={() => setForm(null)} title={editing ? 'แก้ไขสกิน' : 'เพิ่มสกิน'} size="lg">
        {form && (
          <div className="space-y-4">
            <Input label="ชื่อไทย" value={form.name_th} onChange={e => set({ name_th: e.target.value })} />
            <Input label="ชื่อจีน (ตาม BWIKI)" value={form.name_cn} onChange={e => set({ name_cn: e.target.value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="วันที่ออกในเซิร์ฟจีน"
                type="date"
                value={form.released_cn ?? ''}
                onChange={e => set({ released_cn: e.target.value || null })}
              />
              <Select label="ช่องทางที่ได้" value={form.obtain} onChange={e => set({ obtain: e.target.value as SkinObtain })}>
                {OBTAIN_KEYS.map(k => <option key={k} value={k}>{OBTAIN_LABEL[k]}</option>)}
              </Select>
            </div>
            <ImageUpload
              bucket="characters"
              label="ภาพชุด"
              currentUrl={form.image_url || null}
              aspectRatio="banner"
              // อัปโหลดที่เสร็จช้าต้องไม่ไปลงในชุดอื่นที่เปิดแทน
              onUpload={url => setForm(prev => (prev?.id === form.id ? { ...prev, image_url: url } : prev))}
            />
            <div className="flex gap-3 pt-1">
              <Button onClick={handleSave} loading={saving}>{editing ? 'บันทึกการแก้ไข' : 'เพิ่ม'}</Button>
              <Button variant="ghost" onClick={() => setForm(null)}>ยกเลิก</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
