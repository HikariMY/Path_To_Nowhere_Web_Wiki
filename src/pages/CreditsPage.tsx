import { DocPage, DocSection } from '../components/site/DocPage'

const CONTACT_EMAIL = 'earth253371@gmail.com'

/** หน้าให้เครดิตแหล่งข้อมูลที่เว็บนี้ใช้ ชื่อ s1n.gg ต้องอยู่ต่อ ตราบที่ข้อมูลเดิมจากที่นั่นยังแสดงบนเว็บ */
export function CreditsPage() {
  return (
    <DocPage title="เครดิตแหล่งข้อมูล" note="ข้อมูลตัวละครและเกมบนเว็บนี้มาจากที่ไหนบ้าง">
      <DocSection title="เกี่ยวกับ Project Duck">
        <p>
          วิกิและฐานข้อมูลภาษาไทยสำหรับแฟนเกม Path to Nowhere รวบรวมข้อมูลตัวละคร สกิล Crimebrand และอีเวนต์ในเกม
          พร้อมเทียร์ลิสต์และทีมแนะนำจากทีมงาน เปิดดูได้ทั้งหมดโดยไม่ต้องสมัครสมาชิก การเข้าสู่ระบบมีไว้สำหรับทีมงานเท่านั้น
        </p>
        <p lang="en">
          Project Duck is a Thai fan-made wiki and character database for Path to Nowhere.
          Everything is open to read without an account. Signing in is for the site team only.
        </p>
      </DocSection>

      <DocSection title="เกม Path to Nowhere">
        <p>
          ตัวละคร เนื้อเรื่อง ภาพประกอบ และเนื้อหาเกมทั้งหมด เป็นลิขสิทธิ์ของ AISNO ผู้พัฒนาเกม Path to Nowhere
          Project Duck เป็นเว็บไซต์โดยแฟนเกมที่ทำขึ้นเอง ไม่แสวงหากำไร ไม่ได้เป็นทางการ และไม่เกี่ยวข้องกับ AISNO
        </p>
      </DocSection>

      <DocSection title="无期迷途WIKI (BWIKI)">
        <p>
          แหล่งหลักที่เราใช้ตอนนี้ ระดับ สังกัด คลาส และค่าสเตตัสของตัวละครทุกตัวตรวจเทียบกับที่นี่แล้ว
          ส่วนตัวเลขสกิลกำลังทยอยตรวจ รูปสกินและสรุปไกด์โหมดเกมก็อ้างอิงจาก{' '}
          <a href="https://wiki.biligame.com/wqmt/" target="_blank" rel="noopener noreferrer">
            无期迷途WIKI (BWIKI)
          </a>{' '}
          ซึ่งเผยแพร่ภายใต้สัญญาอนุญาต{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.th" target="_blank" rel="noopener noreferrer">
            CC BY-SA 4.0
          </a>{' '}
          เนื้อหาที่แปลและเรียบเรียงเป็นภาษาไทยจากแหล่งนี้ เผยแพร่ภายใต้สัญญาอนุญาตเดียวกัน
        </p>
      </DocSection>

      <DocSection title="Path to Nowhere Wiki (Fandom)">
        <p>
          ข้อมูลตัวละครบางส่วนอ้างอิงจาก{' '}
          <a href="https://path-to-nowhere.fandom.com/" target="_blank" rel="noopener noreferrer">
            Path to Nowhere Wiki
          </a>{' '}
          บน Fandom ซึ่งเผยแพร่ภายใต้สัญญาอนุญาต CC BY-SA เช่นกัน
        </p>
      </DocSection>

      <DocSection title="s1n.gg (ข้อมูลเดิม)">
        <p>
          ข้อมูลช่วงแรกของเว็บ เช่น คำอธิบายสกิล Shackle, Crimebrand build และรูปประกอบ
          ส่วนใหญ่รวบรวมและแปลมาจาก{' '}
          <a href="https://s1n.gg" target="_blank" rel="noopener noreferrer">
            s1n.gg
          </a>{' '}
          และบางส่วนยังแสดงอยู่บนเว็บ ขอบคุณทีมงาน s1n ที่รวบรวมข้อมูลเกมไว้ให้ชุมชน
        </p>
        <p>
          ตั้งแต่วันที่ 29 ธันวาคม 2026 เราไม่นำข้อมูลใหม่จาก s1n.gg มาใช้แล้ว
          และกำลังทยอยตรวจข้อมูลเดิมเทียบกับ BWIKI
        </p>
      </DocSection>

      <DocSection title="ไกด์ เทียร์ลิสต์ และทีม">
        <p>ไกด์ เทียร์ลิสต์ และทีม เป็นผลงานของผู้เขียนแต่ละคน</p>
      </DocSection>

      <DocSection title="ติดต่อเรา">
        <p>
          หากคุณเป็นเจ้าของข้อมูลหรือเนื้อหาส่วนใดบนเว็บนี้ และต้องการให้แก้ไขหรือนำออก ติดต่อได้ที่
          อีเมล <strong className="select-all">{CONTACT_EMAIL}</strong>{' '}
          (<a href={`mailto:${CONTACT_EMAIL}`}>ส่งอีเมล</a>)
        </p>
      </DocSection>
    </DocPage>
  )
}
