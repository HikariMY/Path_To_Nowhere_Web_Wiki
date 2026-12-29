import { Navigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { PageLoader } from '../../components/ui/Spinner'
import { ForumPostPage } from './ForumPostPage'

/** ฟอรัมปิดสำหรับผู้ใช้ทั่วไป แต่แอดมินยังเปิดดูกระทู้จากหลังบ้านได้ */
export function ForumPostGate() {
  const { profile, loading } = useAuth()

  if (loading) return <PageLoader />
  if (profile?.role !== 'admin') return <Navigate to="/" replace />
  return <ForumPostPage />
}
