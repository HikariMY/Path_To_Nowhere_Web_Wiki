import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { PageState } from '../../components/site/PageState'
import { Sheet } from '../../components/site/Sheet'
import { TagMark } from '../../components/site/TagChip'
import { useToast } from '../../components/ui/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { useLoaded } from '../../hooks/useLoaded'
import { JOB_CLASS_LABEL, TENDENCY_ICON } from '../../lib/constants'
import { fullDate } from '../../lib/eventBoard'
import { supabase } from '../../lib/supabase'
import { tagStyle } from '../../lib/tagHue'
import { teamSummary } from '../../lib/team'
import { loadStaffTeams, loadTeam, type TeamView } from './teamData'
import { TeamSheet, type TeamLookup } from './TeamSheet'
import { useTeamLookup } from './useTeamLookup'

/** หน้าดูทีม ลิงก์นี้ใช้แชร์ */
export function TeamDetailPage() {
  const { id = '' } = useParams<{ id: string }>()
  return <TeamLoader key={id} id={id} />
}

function TeamLoader({ id }: { id: string }) {
  const { isAdmin, loading } = useAuth()
  // ห่อผลไว้ในอ็อบเจกต์ แยก "ไม่พบ" ออกจาก "ยังโหลดอยู่"
  const found = useLoaded(useCallback(async () => ({ team: await loadTeam(id) }), [id]))
  const { lookup, failed, retry } = useTeamLookup()
  if (!found.data || !lookup || loading) {
    return <PageState failed={found.failed || failed} onRetry={() => { found.retry(); retry() }} />
  }
  const { team } = found.data
  // ทีมที่สมาชิกเคยจัดไว้ปิดแล้ว เหลือให้แอดมินดู
  if (!team || (!isAdmin && !team.authorIsAdmin)) {
    return (
      <div className="pd"><div className="wrap none">
        <h1>ไม่พบทีมนี้</h1><p className="soft">อาจถูกลบหรือปิดไปแล้ว</p><Link className="btn" to="/teams">ดูทีมทั้งหมด</Link>
      </div></div>
    )
  }
  return <TeamFile team={team} lookup={lookup} />
}

function TeamFile({ team, lookup }: { team: TeamView; lookup: TeamLookup }) {
  return (
    <div className="pd">
      <div className="wrap tmh">
        <Link className="more" to="/teams"><Icon name="left" />ทีมแนะนำ</Link>
        <h1 className="pg">{team.title}</h1>
        <p className="soft small">{[team.isPublic ? '' : 'ทีมส่วนตัว', team.author && `จัดโดย ${team.author}`, `อัปเดต ${fullDate(Date.parse(team.updatedAt))}`].filter(Boolean).join(', ')}</p>
        <Tools team={team} />
      </div>
      <div className="wrap tms2">
        <TeamSheet team={team} lookup={lookup} />
        <Summary team={team} lookup={lookup} />
      </div>
    </div>
  )
}

function Tools({ team }: { team: TeamView }) {
  const { user, isAdmin } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const share = async () => {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      toast('คัดลอกลิงก์ทีมแล้ว', 'success')
    } catch {
      toast(`คัดลอกไม่ได้ ลิงก์คือ ${url}`, 'info')
    }
  }
  const remove = async () => {
    if (!confirm(`ลบทีม "${team.title}"?`)) return
    const { error } = await supabase.from('teams').delete().eq('id', team.id)
    if (error) { toast(`ลบไม่สำเร็จ: ${error.message}`, 'error'); return }
    toast('ลบทีมแล้ว', 'success')
    loadStaffTeams.clear()
    navigate('/teams')
  }

  return (
    <div className="row">
      {team.isPublic && <button type="button" className="btn" onClick={share}><Icon name="copy" />คัดลอกลิงก์</button>}
      {isAdmin && user?.id === team.authorId && <Link className="btn" to={`/teams/${team.id}/edit`}><Icon name="edit" />แก้ไข</Link>}
      {isAdmin && <button type="button" className="btn" onClick={remove}><Icon name="x" />ลบ</button>}
    </div>
  )
}

function Summary({ team, lookup }: { team: TeamView; lookup: TeamLookup }) {
  const { classes, tags } = teamSummary(team.members, lookup.byId)
  if (classes.length === 0) return null
  return (
    <Sheet title="ทีมนี้มีอะไรบ้าง">
      <div className="pad sum2">
        <ul className="row">
          {classes.map(c => <li key={c.key} className="pill cls1">{TENDENCY_ICON[c.key] && <img src={TENDENCY_ICON[c.key]} alt="" />}{JOB_CLASS_LABEL[c.key] ?? c.key} x{c.count}</li>)}
        </ul>
        {tags.length > 0 && (
          <ul className="row">
            {tags.map(t => <li key={t.key} className="pill tgt" style={tagStyle(t.key)}><TagMark tag={t.key} />{t.key}{t.count > 1 && ` x${t.count}`}</li>)}
          </ul>
        )}
      </div>
    </Sheet>
  )
}
