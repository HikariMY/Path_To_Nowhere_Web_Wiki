import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { NAV_LINKS } from '../../lib/navLinks'
import { QuickSearch } from '../search/QuickSearch'
import { Icon } from '../shell/Icon'
import { ThemeSwitch } from '../shell/ThemeSwitch'

export function Navbar() {
  return (
    <header className="sh sh-top">
      <div className="sh-wrap">
        <Link to="/" className="sh-brand"><img src="/web-logo.png" alt="" />Project Duck</Link>
        <nav className="sh-nav" aria-label="เมนูหลัก">
          {NAV_LINKS.map(link => <NavLink key={link.to} to={link.to} end={link.exact}>{link.label}</NavLink>)}
        </nav>
        <QuickSearch />
        <ThemeSwitch />
        <AccountMenu />
      </div>
    </header>
  )
}

/** เห็นเฉพาะคนที่ล็อกอินอยู่ (ทีมงาน) */
function AccountMenu() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null

  const close = () => setOpen(false)
  const leave = async () => {
    await signOut()
    close()
    navigate('/')
  }
  return (
    <div className="sh-user" ref={box}>
      <button type="button" aria-expanded={open} aria-label="เมนูบัญชี" onClick={() => setOpen(v => !v)}><Icon name="user" /></button>
      {open && (
        <div className="sh-user-menu">
          <p>{profile?.display_name || profile?.username || user.email}</p>
          {isAdmin && <Link to="/admin" onClick={close}>แผงผู้ดูแล</Link>}
          {isAdmin && <Link to="/settings" onClick={close}>ตั้งค่าบัญชี</Link>}
          <button type="button" onClick={leave}>ออกจากระบบ</button>
        </div>
      )}
    </div>
  )
}
