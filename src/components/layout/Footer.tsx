import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="sh sh-foot">
      <div className="sh-wrap">
        <p>เว็บไซต์โดยแฟนเกม ไม่เกี่ยวข้องกับ AISNO</p>
        <nav aria-label="เกี่ยวกับเว็บ">
          <Link to="/privacy">นโยบายความเป็นส่วนตัว</Link>
          <Link to="/credits">เครดิต</Link>
        </nav>
      </div>
    </footer>
  )
}
