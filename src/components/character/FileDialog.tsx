import { useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

/** หน้าต่างอ่านอย่างเดียว: Esc กดพื้นหลัง หรือปุ่มปิด · โฟกัสกลับไปที่ปุ่มเดิมเอง */
export function FileDialog({ title, wide = false, onClose, onKeyDown, children }: {
  title: ReactNode
  wide?: boolean
  onClose: () => void
  onKeyDown?: (e: KeyboardEvent<HTMLDialogElement>) => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  // layout effect: ต้อง close() ก่อนถูกถอดออกจากหน้า เบราว์เซอร์จึงคืนโฟกัสให้ปุ่มเดิม
  useLayoutEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => el?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="cf-dialog"
      data-wide={wide || undefined}
      aria-labelledby="cf-dialog-title"
      onCancel={e => { e.preventDefault(); onClose() }}
      onKeyDown={onKeyDown}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="cf-dialog-in">
        <div className="cf-dialog-head">
          <h2 id="cf-dialog-title">{title}</h2>
          <button type="button" className="cf-btn" onClick={onClose}>ปิด</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
