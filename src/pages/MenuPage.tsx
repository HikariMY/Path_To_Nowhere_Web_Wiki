import { Link } from 'react-router-dom'
import { ThemeSwitch } from '../components/shell/ThemeSwitch'

const ENTRIES = [
  { to: '/crimebrands', label: 'Crimebrands', note: 'เอฟเฟกต์และผลของแต่ละชุด' },
  { to: '/tier-lists', label: 'เทียร์ลิสต์', note: 'อันดับที่ทีมงานจัด' },
  { to: '/teams', label: 'ทีม', note: 'ทีมพร้อม Crimebrand' },
  { to: '/game-info', label: 'ข้อมูลเกม', note: 'คลาส Alignment และแท็ก' },
] as const

/** หน้าที่ไม่มีปุ่มของตัวเองในแถบล่างของมือถือ */
export function MenuPage() {
  return (
    <div className="pd">
      <div className="wrap lead"><h1 className="pg">เมนู</h1></div>
      <nav className="wrap go1 go2" aria-label="หน้าทั้งหมด">
        {ENTRIES.map(e => (
          <Link key={e.to} to={e.to}><span><strong>{e.label}</strong><span>{e.note}</span></span></Link>
        ))}
      </nav>
      <div className="wrap tw"><strong>ธีม</strong><ThemeSwitch /></div>
    </div>
  )
}
