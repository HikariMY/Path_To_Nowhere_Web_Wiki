import { cachedLoad } from '../../lib/cachedLoad'
import { supabase } from '../../lib/supabase'
import { parseMembers, type TeamMember } from '../../lib/team'

export interface TeamView {
  id: string
  title: string
  description: string | null
  isPublic: boolean
  updatedAt: string
  authorId: string
  authorIsAdmin: boolean
  author: string
  members: TeamMember[]
}

const LIST_LIMIT = 50
const COLUMNS = 'id, title, description, is_public, updated_at, author_id, members, author:profiles!inner(username, display_name, role)'

interface AuthorRow { username: string; display_name: string | null; role: string }
interface TeamRecord {
  id: string
  title: string
  description: string | null
  is_public: boolean
  updated_at: string
  author_id: string
  members: unknown
  author: AuthorRow | AuthorRow[] | null
}

function toView(row: TeamRecord): TeamView {
  const author = Array.isArray(row.author) ? row.author[0] : row.author
  return {
    id: row.id, title: row.title, description: row.description, isPublic: row.is_public, updatedAt: row.updated_at,
    authorId: row.author_id, authorIsAdmin: author?.role === 'admin', author: author?.display_name || author?.username || '',
    members: parseMembers(row.members),
  }
}

const listQuery = () => supabase.from('teams').select(COLUMNS).order('updated_at', { ascending: false }).limit(LIST_LIMIT)

/** ทีมที่ทีมงานจัดและเปิดสาธารณะ */
export const loadStaffTeams = cachedLoad(async (): Promise<TeamView[]> => {
  const { data, error } = await listQuery().eq('is_public', true).eq('author.role', 'admin')
  if (error) throw error
  return (data as unknown as TeamRecord[]).map(toView)
})

/** ทีมของแอดมินคนนั้น รวมที่ยังไม่เปิดสาธารณะ */
export async function loadTeamsOf(userId: string): Promise<TeamView[]> {
  const { data, error } = await listQuery().eq('author_id', userId)
  if (error) throw error
  return (data as unknown as TeamRecord[]).map(toView)
}

export async function loadTeam(id: string): Promise<TeamView | null> {
  const { data, error } = await supabase.from('teams').select(COLUMNS).eq('id', id).maybeSingle()
  if (error) throw error
  return data ? toView(data as unknown as TeamRecord) : null
}
