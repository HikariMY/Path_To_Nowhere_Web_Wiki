import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Crown, Plus, Clock } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import type { TierListWithAuthor } from '../../types'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Avatar } from '../../components/ui/Avatar'
import { PageLoader } from '../../components/ui/Spinner'
import { useAuth } from '../../contexts/AuthContext'
import { formatRelativeTime } from '../../lib/utils'
import { readTierListMeta } from '../../lib/tierList'
import { TierServerBadges } from '../../components/tier-lists/TierParts'

const metaOf = (t: TierListWithAuthor) => readTierListMeta(t as unknown as Record<string, unknown>)
// ทางการ: อันปัจจุบันก่อน (Global แล้วค่อย CN) ตามด้วยแพทช์ก่อนหน้า
const officialOrder = (t: TierListWithAuthor) => {
  const m = metaOf(t)
  return (m.isArchived ? 2 : 0) + (m.server === 'cn' ? 1 : 0)
}

export function TierListsPage() {
  const { isAdmin } = useAuth()
  const [lists, setLists] = useState<TierListWithAuthor[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchLists = async () => {
      const { data, error } = await supabase
        .from('tier_lists')
        .select('*, author:profiles(id, username, avatar_url, role)')
        .eq('is_public', true)
        .eq('is_official', true)
        .order('updated_at', { ascending: false })

      if (error) {
        console.error('โหลดเทียร์ลิสต์ไม่สำเร็จ', error)
        setLoadFailed(true)
      }
      setLists(((data ?? []) as TierListWithAuthor[]).sort((a, b) => officialOrder(a) - officialOrder(b)))
      setLoading(false)
    }
    fetchLists()
  }, [])

  if (loading) return <PageLoader />

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-3xl font-bold text-ptn-text flex items-center gap-3">
            <BarChart3 size={28} className="text-ptn-gold" />
            เทียร์ลิสต์
          </h1>
          <p className="text-ptn-muted mt-1">จัดอันดับตัวละครโดยทีมงาน</p>
        </div>
        {isAdmin && (
          <Link to="/tier-lists/create">
            <Button variant="cyan" size="sm">
              <Plus size={14} /> สร้างเทียร์ลิสต์
            </Button>
          </Link>
        )}
      </div>

      <div className="space-y-4">
        {lists.length === 0 && (
          <Card className="p-8 text-center text-ptn-muted">
            <Crown size={40} className="mx-auto mb-3 opacity-30" />
            <p>{loadFailed ? 'โหลดเทียร์ลิสต์ไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง' : 'ยังไม่มีเทียร์ลิสต์'}</p>
          </Card>
        )}
        {lists.map((tier, i) => {
          const archivedStart = metaOf(tier).isArchived && (i === 0 || !metaOf(lists[i - 1]).isArchived)
          return (
            <div key={tier.id} className="space-y-4">
              {archivedStart && <h2 className="pt-2 text-sm font-semibold text-ptn-muted">แพทช์ก่อนหน้า</h2>}
              <TierListCard tierList={tier} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TierListCard({ tierList }: { tierList: TierListWithAuthor }) {
  const tiers = (tierList.tiers as Array<{ label: string; color: string; character_ids: string[] }>) || []
  const meta = metaOf(tierList)

  return (
    <Link to={`/tier-lists/${tierList.id}`}>
      <Card hover className="p-5">
        <div className="flex items-start gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {tierList.is_official && (
                <span className="flex items-center gap-1 text-xs text-ptn-gold bg-ptn-gold/10 border border-ptn-gold/20 px-2 py-0.5 rounded">
                  <Crown size={10} /> ทางการ
                </span>
              )}
              <TierServerBadges server={meta.server} archived={meta.isArchived} official={tierList.is_official} />
              {tierList.patch_version && (
                <span className="text-xs text-ptn-muted bg-ptn-elevated border border-ptn-border px-2 py-0.5 rounded">
                  v{tierList.patch_version}
                </span>
              )}
            </div>
            <h3 className="font-heading text-lg font-semibold text-ptn-text group-hover:text-ptn-red">
              {tierList.title}
            </h3>
            {tierList.description && (
              <p className="text-sm text-ptn-muted mt-1 line-clamp-2">{tierList.description}</p>
            )}

            {/* Tier preview */}
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              {tiers.slice(0, 6).map((tier, i) => (
                <div
                  key={i}
                  className="flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border"
                  style={{
                    borderColor: `${tier.color}40`,
                    background: `${tier.color}15`,
                    color: tier.color,
                  }}
                >
                  {tier.label}
                  {tier.character_ids.length > 0 && (
                    <span className="opacity-60">({tier.character_ids.length})</span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center gap-4 mt-3 text-xs text-ptn-muted">
              <div className="flex items-center gap-1">
                <Avatar src={tierList.author.avatar_url} username={tierList.author.username} size="sm" />
                <span>{tierList.author.username}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock size={11} />
                {formatRelativeTime(tierList.updated_at)}
              </div>
            </div>
          </div>

        </div>
      </Card>
    </Link>
  )
}
