import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="sh sh-foot">
      <div className="sh-wrap">
        {/* Google ตรวจจากหน้าแรกว่าแอปชื่ออะไร ทำอะไร และลิงก์นโยบายอยู่ไหน ห้ามเอาบรรทัดนี้ออก */}
        <p>Project Duck วิกิและฐานข้อมูลตัวละคร Path to Nowhere ภาษาไทย ทำโดยแฟนเกม ไม่เกี่ยวข้องกับ AISNO</p>
        <nav aria-label="เกี่ยวกับเว็บ">
          <Link to="/privacy">นโยบายความเป็นส่วนตัว</Link>
          <Link to="/credits">เครดิต</Link>
        </nav>
      </div>
    </footer>
  )
}
