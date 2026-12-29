import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useScrollMemory } from '../../hooks/useScrollMemory'
import { Icon } from '../shell/Icon'
import { BottomTabs } from './BottomTabs'
import { Footer } from './Footer'
import { Navbar } from './Navbar'

const AWAY_CLASS = 'nav-away'
const AWAY_AFTER = 160   // เลื่อนลงเกินนี้ (px) เมนูบนของมือถือจึงหลบ
const MIN_MOVE = 8
const SHOW_UP_AFTER = 900

/** มือถือ: เมนูบนหลบตอนอ่านลง กลับมาตอนเลื่อนขึ้น (คลาสบน html ให้แถบติดจออื่นขยับตาม) */
function useNavAway() {
  const { pathname } = useLocation()
  useEffect(() => {
    const root = document.documentElement
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < MIN_MOVE) return
      root.classList.toggle(AWAY_CLASS, y > last && y > AWAY_AFTER)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => { document.documentElement.classList.remove(AWAY_CLASS) }, [pathname])
}

function ScrollToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_UP_AFTER)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!visible) return null
  return (
    <button type="button" className="sh sh-up" aria-label="กลับขึ้นบน" onClick={() => window.scrollTo({ top: 0 })}>
      <Icon name="up" />
    </button>
  )
}

export function Layout() {
  const main = useRef<HTMLElement>(null)
  useNavAway()
  useScrollMemory()
  return (
    <div className="sh site">
      <button type="button" className="sh-skip" onClick={() => main.current?.focus()}>ข้ามไปเนื้อหา</button>
      <Navbar />
      <main ref={main} className="site-main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <BottomTabs />
      <ScrollToTop />
    </div>
  )
}
