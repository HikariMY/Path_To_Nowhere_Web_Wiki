/** ข้อความระหว่างโหลดหรือโหลดไม่ได้ ใช้กับหน้ารวมทุกหน้า */
export function PageState({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  return (
    <div className="pd">
      <div className="wrap none" role="status">
        <p>{failed ? 'โหลดข้อมูลไม่สำเร็จ' : 'กำลังโหลด'}</p>
        {failed && <button type="button" className="btn main" onClick={onRetry}>ลองใหม่</button>}
      </div>
    </div>
  )
}
