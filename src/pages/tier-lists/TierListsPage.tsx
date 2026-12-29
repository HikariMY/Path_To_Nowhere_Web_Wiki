import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { PageState } from '../../components/site/PageState'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { useLoaded } from '../../hooks/useLoaded'
import { fullDate } from '../../lib/eventBoard'
import { loadRoster, type SiteCharacter } from '../../lib/siteRoster'
import { supabase } from '../../lib/supabase'
import { loadTierList, loadTierLists, tabLabel, type TierListView } from './tierData'
import { TierRows } from './TierRows'
import { TierSource } from './TierSource'

/** /tier-lists เปิดอันปัจจุบัน · /tier-lists/:id เปิดอันนั้น (ลิงก์เดิมที่แชร์ไว้ยังใช้ได้) */
export function TierListsPage() {
  const { id } = useParams<{ id: string }>()
  const lists = useLoaded(loadTierLists)
  const roster = useLoaded(loadRoster)
  const { isAdmin, loading: authLoading } = useAuth()
  const official = id ? lists.data?.find(t => t.id === id) : lists.data?.[0]
  // ไม่อยู่ในรายการทางการ: ให้เฉพาะแอดมินเปิดดู
  const extra = useExtra(id, lists.data !== null && !official && isAdmin)

  if (!lists.data || !roster.data) {
    return <PageState failed={lists.failed || roster.failed} onRetry={() => { lists.retry(); roster.retry() }} />
  }
  const shown = official ?? extra.list
  if (id && !shown && (authLoading || extra.loading)) return <PageState failed={false} onRetry={lists.retry} />

  return (
    <div className="pd">
      <div className="wrap lead">
        <h1 className="pg">เทียร์ลิสต์</h1>
        {lists.data.length > 1 && (
          <nav className="seg" aria-label="เลือกเทียร์ลิสต์">
            {lists.data.map(t => <Link key={t.id} to={`/tier-lists/${t.id}`} aria-current={t.id === shown?.id ? 'page' : undefined}>{tabLabel(t)}</Link>)}
          </nav>
        )}
        {isAdmin && <Link className="btn" to="/tier-lists/create"><Icon name="plus" />สร้างเทียร์ลิสต์</Link>}
      </div>
      {shown
        ? <TierFile key={shown.id} list={shown} lists={lists.data} roster={roster.data} isAdmin={isAdmin} />
        : (
          <div className="wrap none">
            <h2>{id ? 'ไม่พบเทียร์ลิสต์นี้' : 'ยังไม่มีเทียร์ลิสต์'}</h2>
            {id && <Link className="btn" to="/tier-lists">ดูอันปัจจุบัน</Link>}
          </div>
        )}
    </div>
  )
}

function useExtra(id: string | undefined, wanted: boolean): { list: TierListView | null; loading: boolean } {
  const [found, setFound] = useState<{ id: string; list: TierListView | null } | null>(null)
  useEffect(() => {
    if (!id || !wanted) return
    let cancelled = false
    loadTierList(id)
      .then(list => { if (!cancelled) setFound({ id, list }) })
      .catch((error: unknown) => {
        console.error('โหลดเทียร์ลิสต์ไม่สำเร็จ', error)
        if (!cancelled) setFound({ id, list: null })
      })
    return () => { cancelled = true }
  }, [id, wanted])
  const current = found?.id === id ? found : null
  return { list: current?.list ?? null, loading: wanted && !current }
}

function TierFile({ list, lists, roster, isAdmin }: {
  list: TierListView
  lists: readonly TierListView[]
  roster: readonly SiteCharacter[]
  isAdmin: boolean
}) {
  const other = list.official
    ? lists.find(t => !t.meta.isArchived && t.meta.server !== list.meta.server)
    : undefined
  return (
    <div className="wrap">
      <div className="tinfo">
        <h2>{list.title}</h2>
        {list.description && <p className="soft">{list.description}</p>}
        <p className="small soft">{[list.patch, `อัปเดต ${fullDate(Date.parse(list.updatedAt))}`].filter(Boolean).join(', ')}</p>
        {isAdmin && <AdminTools list={list} />}
      </div>
      <TierRows list={list} roster={roster} other={other} />
      <TierSource meta={list.meta} official={list.official} />
    </div>
  )
}

function AdminTools({ list }: { list: TierListView }) {
  const { toast } = useToast()
  const navigate = useNavigate()
  const remove = async () => {
    if (!confirm('ยืนยันการลบเทียร์ลิสต์นี้?')) return
    const { error } = await supabase.from('tier_lists').delete().eq('id', list.id)
    if (error) { toast(`ลบไม่สำเร็จ: ${error.message}`, 'error'); return }
    toast('ลบเทียร์ลิสต์สำเร็จ', 'success')
    loadTierLists.clear()
    navigate('/tier-lists')
  }
  return (
    <div className="row">
      <Link className="btn" to={`/tier-lists/${list.id}/edit`}><Icon name="edit" />แก้ไข</Link>
      <button type="button" className="btn" onClick={remove}><Icon name="x" />ลบ</button>
    </div>
  )
}
