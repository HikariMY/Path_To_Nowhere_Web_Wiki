import type { IconName } from '../components/shell/Icon'

// เมนูหลักของเว็บ — ใช้ทั้งแถบเมนูบนสุด (Navbar) และค้นหาด่วน (Ctrl+K)
export interface NavLinkItem {
  to: string
  label: string
  /** ชื่ออังกฤษ ให้ค้นหาด่วนเจอทั้งไทยและอังกฤษ */
  en: string
  exact: boolean
}

export const NAV_LINKS: readonly NavLinkItem[] = [
  { to: '/',            label: 'หน้าแรก',    en: 'Home',        exact: true },
  { to: '/characters',  label: 'ตัวละคร',    en: 'Characters',  exact: false },
  { to: '/crimebrands', label: 'Crimebrands', en: 'Crimebrands', exact: false },
  { to: '/modes',       label: 'ไกด์โหมด',   en: 'Mode Guides', exact: false },
  { to: '/tier-lists',  label: 'เทียร์ลิสต์', en: 'Tier Lists',  exact: false },
  { to: '/teams',       label: 'ทีม',        en: 'Teams',       exact: false },
  { to: '/game-info',   label: 'ข้อมูลเกม',  en: 'Game Info',   exact: false },
]

export interface BottomTab {
  to: string
  label: string
  icon: IconName
}

/** แถบล่างของจอเล็ก: หน้าที่ไม่มีปุ่มของตัวเองอยู่ใต้ "เมนู" */
export const BOTTOM_TABS: readonly BottomTab[] = [
  { to: '/',           label: 'หน้าแรก',  icon: 'home' },
  { to: '/characters', label: 'ตัวละคร',  icon: 'users' },
  { to: '/modes',      label: 'ไกด์โหมด', icon: 'book' },
  { to: '/menu',       label: 'เมนู',     icon: 'menu' },
]

const MENU_TAB = '/menu'

const isUnder = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`)

export function activeTab(pathname: string): string {
  if (pathname === '/') return '/'
  return BOTTOM_TABS.find(t => t.to !== '/' && isUnder(pathname, t.to))?.to ?? MENU_TAB
}
