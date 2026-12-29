import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { visibleCodes } from '../lib/redeemCodes'
import { useToast } from '../components/ui/Toast'
import type { RedeemCodeRow } from '../types'

// ก่อนรัน supabase_migration_redeem_codes.sql ตารางยังไม่มี → query คืน error
// ถือว่าไม่มีโค้ด แล้วไม่แสดงอะไร หน้าเว็บส่วนอื่นทำงานต่อได้ตามปกติ

/** โค้ดที่เปิดอยู่และยังไม่หมดอายุ — null = กำลังโหลด */
export function useRedeemCodes(): RedeemCodeRow[] | null {
  const [codes, setCodes] = useState<RedeemCodeRow[] | null>(null)
  useEffect(() => {
    let cancelled = false
    fetchCodes().then(rows => { if (!cancelled) setCodes(rows) })
    return () => { cancelled = true }
  }, [])
  return codes
}

async function fetchCodes(): Promise<RedeemCodeRow[]> {
  const { data, error } = await supabase
    .from('redeem_codes').select('*').eq('is_active', true).order('sort_order').order('created_at')
  if (error || !data) return []
  return visibleCodes(data as RedeemCodeRow[])
}

/** คัดลอกโค้ดแล้วแจ้งผล — บางเบราว์เซอร์ (http / iframe) ไม่ให้ใช้ clipboard */
export function useCopyCode(): (code: string) => Promise<void> {
  const { toast } = useToast()
  return useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      toast(`คัดลอก ${code} แล้ว`, 'success')
    } catch {
      toast('คัดลอกไม่ได้ — กดค้างที่โค้ดแล้วคัดลอกเอง', 'error')
    }
  }, [toast])
}
