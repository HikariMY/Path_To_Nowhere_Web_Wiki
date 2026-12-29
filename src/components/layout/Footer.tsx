import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="border-t border-ptn-border bg-ptn-surface mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/web-logo.png" alt="Project Duck" className="h-8 w-auto object-contain" />
            <span className="font-heading text-lg font-bold tracking-wide duck-logo-text">
              PROJECT DUCK
            </span>
          </div>

          <div className="flex flex-wrap justify-center gap-4 text-sm text-ptn-muted">
            <Link to="/" className="hover:text-ptn-text transition-colors">หน้าแรก</Link>
            <Link to="/characters" className="hover:text-ptn-text transition-colors">ตัวละคร</Link>
            <Link to="/tier-lists" className="hover:text-ptn-text transition-colors">เทียร์ลิสต์</Link>
            <Link to="/crimebrands" className="hover:text-ptn-text transition-colors">Crimebrands</Link>
            <Link to="/privacy" className="hover:text-ptn-text transition-colors">นโยบายความเป็นส่วนตัว</Link>
            <Link to="/credits" className="hover:text-ptn-text transition-colors">เครดิต</Link>
          </div>

          <p className="text-xs text-ptn-disabled text-center">
            © 2025 Project Duck — เว็บไซต์โดยแฟนเกม ไม่เกี่ยวข้องกับ AISNO
          </p>
        </div>
      </div>
    </footer>
  )
}
