import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { PageState } from '../../components/site/PageState'
import { useAuth } from '../../contexts/AuthContext'
import { useLoaded } from '../../hooks/useLoaded'
import { loadStaffTeams, loadTeamsOf, type TeamView } from './teamData'
import { TeamSheet } from './TeamSheet'
import { useTeamLookup } from './useTeamLookup'

export function TeamsPage() {
  const { user, isAdmin } = useAuth()
  const [mine, setMine] = useState(false)
  const own = mine && isAdmin ? user?.id : undefined
  return (
    <div className="pd">
      <div className="wrap lead">
        <h1 className="pg">ทีมแนะนำ</h1>
        <p className="soft">ทีมที่ทีมงานจัดไว้ พร้อม Crimebrand ของแต่ละคน</p>
        {isAdmin && (
          <div className="row">
            <button type="button" className="chip" aria-pressed={mine} onClick={() => setMine(v => !v)}>ทีมของฉัน</button>
            <Link className="btn" to="/teams/new"><Icon name="plus" />จัดทีมใหม่</Link>
          </div>
        )}
      </div>
      {own ? <MyTeams key={own} userId={own} /> : <StaffTeams />}
    </div>
  )
}

function StaffTeams() {
  const teams = useLoaded(loadStaffTeams)
  return <TeamList teams={teams.data} failed={teams.failed} onRetry={teams.retry} empty="ยังไม่มีทีมจากทีมงาน" />
}

function MyTeams({ userId }: { userId: string }) {
  const teams = useLoaded(useCallback(() => loadTeamsOf(userId), [userId]))
  return <TeamList teams={teams.data} failed={teams.failed} onRetry={teams.retry} empty="คุณยังไม่ได้จัดทีม" />
}

function TeamList({ teams, failed, onRetry, empty }: { teams: TeamView[] | null; failed: boolean; onRetry: () => void; empty: string }) {
  const { lookup, failed: lookupFailed, retry } = useTeamLookup()
  if (!teams || !lookup) return <PageState failed={failed || lookupFailed} onRetry={() => { onRetry(); retry() }} />
  if (teams.length === 0) return <div className="wrap none"><h2>{empty}</h2></div>
  return (
    <div className="wrap tms2">
      {teams.map(t => (
        <TeamSheet key={t.id} team={t} lookup={lookup}
          title={<Link className="tlk" to={`/teams/${t.id}`}>{t.title}{!t.isPublic && <span className="tag">ส่วนตัว</span>}<Icon name="right" /></Link>} />
      ))}
    </div>
  )
}
