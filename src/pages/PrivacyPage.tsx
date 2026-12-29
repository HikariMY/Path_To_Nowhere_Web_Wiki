import type { ReactNode } from 'react'

const CONTACT_EMAIL = 'earth253371@gmail.com'
const UPDATED_AT = '29 ธันวาคม 2026'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="font-heading text-lg font-semibold text-ptn-text mb-3">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-ptn-muted">{children}</div>
    </section>
  )
}

/** นโยบายความเป็นส่วนตัว — Google ต้องใช้ลิงก์หน้านี้ก่อนเปิดล็อกอินด้วย Google ให้ทุกคน */
export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-heading text-2xl font-bold text-ptn-text mb-1">นโยบายความเป็นส่วนตัว</h1>
      <p className="text-xs text-ptn-disabled mb-8">ปรับปรุงล่าสุด {UPDATED_AT}</p>

      <Section title="เกี่ยวกับเว็บไซต์">
        <p>
          Project Duck เป็นเว็บไซต์โดยแฟนเกม Path to Nowhere ภาษาไทย ดำเนินการโดยอาสาสมัคร
          ไม่ได้เป็นทางการและไม่เกี่ยวข้องกับ AISNO หน้านี้อธิบายว่าเราเก็บข้อมูลอะไร ใช้ทำอะไร และคุณจัดการข้อมูลของคุณได้อย่างไร
        </p>
      </Section>

      <Section title="ปิดระบบสมาชิกแล้ว">
        <p>
          เว็บไซต์เปิดให้ดูได้ทั้งหมดโดยไม่ต้องมีบัญชี และไม่รับสมัครสมาชิกใหม่ การเข้าสู่ระบบเหลือไว้สำหรับทีมงานเท่านั้น
          ข้อมูลบัญชีและเนื้อหาที่สมาชิกเคยให้ไว้ยังเก็บอยู่ในฐานข้อมูล จนกว่าเจ้าของจะขอลบหรือเราลบเอง
        </p>
      </Section>

      <Section title="ข้อมูลที่เราเก็บ">
        <ul className="list-disc space-y-1 pl-5">
          <li><span className="text-ptn-text">ข้อมูลบัญชี</span> — อีเมล ชื่อผู้ใช้ ชื่อที่แสดง รูปโปรไฟล์ และคำอธิบายตัวเองที่เจ้าของบัญชีกรอก</li>
          <li>
            <span className="text-ptn-text">ข้อมูลจาก Discord / Google</span> — เมื่อเข้าสู่ระบบผ่านบริการเหล่านี้
            เราได้รับเฉพาะรหัสบัญชี ชื่อผู้ใช้ ชื่อที่แสดง รูปโปรไฟล์ และอีเมล
            เราไม่ได้รับรหัสผ่าน ข้อความ รายชื่อเพื่อน หรือเซิร์ฟเวอร์ของคุณ
          </li>
          <li><span className="text-ptn-text">เนื้อหาที่คุณสร้าง</span> — กระทู้ ความคิดเห็น เทียร์ลิสต์ ไกด์ ทีม ตัวละครโปรด และรูปภาพที่สมาชิกเคยสร้างหรืออัปโหลดไว้ ส่วนนี้ไม่แสดงบนหน้าเว็บสาธารณะแล้ว ยกเว้นของทีมงาน</li>
          <li><span className="text-ptn-text">ข้อมูลในเบราว์เซอร์</span> — โทเคนการเข้าสู่ระบบ และธีมที่เลือก เก็บไว้ในเบราว์เซอร์ของคุณ (localStorage)</li>
        </ul>
        <p>เราไม่ใช้โฆษณา ไม่ใช้เครื่องมือติดตามพฤติกรรม และไม่เก็บข้อมูลการชำระเงินใด ๆ</p>
      </Section>

      <Section title="เราใช้ข้อมูลอย่างไร">
        <ul className="list-disc space-y-1 pl-5">
          <li>ยืนยันตัวตนของทีมงานที่เข้าสู่ระบบ</li>
          <li>แสดงชื่อผู้เขียนคู่กับเนื้อหาของทีมงาน</li>
          <li>ดูแลเว็บ เช่น ตรวจสอบและลบเนื้อหาที่ผิดกฎ</li>
        </ul>
        <p>เราไม่ขาย ไม่ให้เช่า และไม่แบ่งปันข้อมูลส่วนตัวของคุณให้บุคคลภายนอกเพื่อการตลาด</p>
      </Section>

      <Section title="ที่เก็บข้อมูลและผู้ให้บริการ">
        <p>
          ข้อมูลบัญชีและเนื้อหาเก็บไว้ที่ Supabase ซึ่งเป็นผู้ให้บริการฐานข้อมูลและระบบยืนยันตัวตนของเว็บไซต์
          การเข้าสู่ระบบผ่าน Discord หรือ Google อยู่ภายใต้นโยบายความเป็นส่วนตัวของบริการนั้น ๆ ด้วย
        </p>
      </Section>

      <Section title="สิทธิ์ของคุณ">
        <ul className="list-disc space-y-1 pl-5">
          <li>ถอนสิทธิ์ของเว็บไซต์จากฝั่ง Discord / Google ได้โดยตรง</li>
          <li>ขอสำเนาข้อมูล หรือขอลบบัญชีพร้อมข้อมูลทั้งหมด โดยส่งอีเมลจากอีเมลที่ใช้สมัครมาที่ด้านล่าง เราจะดำเนินการภายใน 30 วัน</li>
        </ul>
      </Section>

      <Section title="การเปลี่ยนแปลงนโยบาย">
        <p>หากมีการเปลี่ยนแปลง เราจะแก้ไขหน้านี้และปรับวันที่ปรับปรุงล่าสุดด้านบน</p>
      </Section>

      <Section title="ติดต่อเรา">
        <p>
          อีเมล: <span className="select-all text-ptn-text">{CONTACT_EMAIL}</span>{' '}
          (<a href={`mailto:${CONTACT_EMAIL}`} className="text-ptn-cyan hover:underline">ส่งอีเมล</a>)
        </p>
      </Section>
    </div>
  )
}
