import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { authCallbackUrl, type SocialProvider } from '../lib/authRedirect'
import type { Profile } from '../types'

/** เข้าใช้ไม่ได้เพราะอะไร: ไม่ใช่แอดมิน หรือโหลดโปรไฟล์ไม่สำเร็จ */
export type AccessIssue = 'not-admin' | 'profile-failed'

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  isAdmin: boolean
  isModerator: boolean
  loading: boolean
  accessIssue: AccessIssue | null
  signIn: (email: string, password: string) => Promise<{ error: Error | null; issue?: AccessIssue }>
  /** ล็อกอินผ่าน Discord/Google — พาไปหน้าแพลตฟอร์ม แล้วกลับมาที่ /auth/callback?next=... */
  signInWithProvider: (provider: SocialProvider, next?: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [accessIssue, setAccessIssue] = useState<AccessIssue | null>(null)

  // บัญชีที่ล็อกอินอยู่ตอนนี้ — ผลโหลดที่มาช้าของบัญชีก่อนหน้าต้องไม่ไปทับหรือเตะ session ปัจจุบัน
  const currentUserId = useRef<string | null>(null)

  // เว็บเหลือเฉพาะบัญชีแอดมิน — บัญชีอื่น (รวม session เก่าของสมาชิก) ถูกออกจากระบบทันที
  const fetchProfile = async (userId: string): Promise<AccessIssue | null> => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    const isCurrent = currentUserId.current === userId
    if (error) {
      console.error('โหลดโปรไฟล์ไม่สำเร็จ', error)
      if (!isCurrent) return 'profile-failed'
      // เน็ตหลุดตอนต่ออายุ token ไม่ควรเด้งแอดมินออกจากหน้าที่กำลังแก้อยู่
      setProfile(prev => prev?.id === userId ? prev : null)
      setAccessIssue('profile-failed')
      return 'profile-failed'
    }
    if (data?.role !== 'admin') {
      if (!isCurrent) return 'not-admin'
      setProfile(null)
      setAccessIssue('not-admin')
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) console.error('ออกจากระบบไม่สำเร็จ', signOutError)
      return 'not-admin'
    }
    if (!isCurrent) return null
    setProfile(data)
    setAccessIssue(null)
    return null
  }

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      currentUserId.current = session?.user.id ?? null
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id).finally(() => setLoading(false))
      } else {
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      currentUserId.current = session?.user.id ?? null
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { error: error as Error }
    const issue = await fetchProfile(data.user.id)
    return issue ? { error: new Error(issue), issue } : { error: null }
  }

  const signInWithProvider = async (provider: SocialProvider, next?: string) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: authCallbackUrl(window.location.origin, next) },
    })
    return { error: error as Error | null }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setProfile(null)
  }

  const isAdmin = profile?.role === 'admin'
  const isModerator = profile?.role === 'admin' || profile?.role === 'moderator'

  return (
    <AuthContext.Provider value={{
      session, user, profile, isAdmin, isModerator,
      loading, accessIssue, signIn, signInWithProvider, signOut, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
