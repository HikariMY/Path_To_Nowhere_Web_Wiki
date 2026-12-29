import { describe, expect, it } from 'vitest'
import { NAV_LINKS } from './navLinks'

describe('NAV_LINKS', () => {
  it('ไม่มีลิงก์ไปฟอรัมที่ปิดแล้ว', () => {
    expect(NAV_LINKS.some(link => link.to.startsWith('/forum'))).toBe(false)
  })
})
