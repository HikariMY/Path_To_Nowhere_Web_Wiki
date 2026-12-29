import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ThemeSwitch } from '../components/shell/ThemeSwitch'
import { Art } from '../components/site/cards'
import { useLoaded } from '../hooks/useLoaded'
import { loadRoster } from '../lib/siteRoster'
import { loadBrands } from './crimebrands/brandData'
import { SEA_MAP } from './modes/modeData'
import { loadStaffTeams } from './teams/teamData'

const TIER_FACE = 'augustus'
const TEAM_FACE = 'yao'
const BRAND_ART = 'corridor-echo'

/** หน้าที่ไม่มีปุ่มของตัวเองในแถบล่างของมือถือ · ภาพกับจำนวนมาทีหลังได้ ลิงก์ใช้ได้ทันที */
export function MenuPage() {
  const { data: catalog } = useLoaded(loadBrands)
  const { data: roster } = useLoaded(loadRoster)
  const { data: teams } = useLoaded(loadStaffTeams)
  const face = (slug: string) => {
    const character = roster?.find(c => c.slug === slug)
    return character && <Art character={character} whole eager />
  }
  const brandArt = catalog?.brands.find(b => b.slug === BRAND_ART)?.artwork_url
  return (
    <div className="pd">
      <div className="wrap lead"><h1 className="pg">เมนู</h1></div>
      <nav className="wrap go1 go2" aria-label="หน้าทั้งหมด">
        <Tile to="/crimebrands" label="Crimebrands" note={catalog ? `${catalog.brands.length} ชุด` : 'ผลของแต่ละชุด'}>{brandArt && <img src={brandArt} alt="" />}</Tile>
        <Tile to="/tier-lists" label="เทียร์ลิสต์" note="อันดับที่ทีมงานจัด">{face(TIER_FACE)}</Tile>
        <Tile to="/teams" label="ทีม" note={teams ? `${teams.length} ทีมพร้อม Crimebrand` : 'ทีมพร้อม Crimebrand'}>{face(TEAM_FACE)}</Tile>
        <Tile to="/game-info" label="ข้อมูลเกม" note="คลาส Alignment และแท็ก"><img src={SEA_MAP} alt="" /></Tile>
      </nav>
      <div className="wrap tw"><strong>ธีม</strong><ThemeSwitch /></div>
    </div>
  )
}

function Tile({ to, label, note, children }: { to: string; label: string; note: string; children: ReactNode }) {
  return <Link to={to}>{children}<span><strong>{label}</strong><span>{note}</span></span></Link>
}
