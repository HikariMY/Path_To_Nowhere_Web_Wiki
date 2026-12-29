import { describe, expect, it } from 'vitest'
import { activeTab, NAV_LINKS } from './navLinks'

describe('NAV_LINKS', () => {
  it('ไม่มีลิงก์ไปฟอรัมที่ปิดแล้ว', () => {
    expect(NAV_LINKS.some(link => link.to.startsWith('/forum'))).toBe(false)
  })
})

describe('activeTab', () => {
  it('หน้าย่อยอยู่ใต้แท็กของหน้าหลัก', () => {
    expect(activeTab('/')).toBe('/')
    expect(activeTab('/characters/hestia')).toBe('/characters')
    expect(activeTab('/modes/dark-domain')).toBe('/modes')
  })
  it('หน้าที่ไม่มีแท็บของตัวเองอยู่ใต้เมนู', () => {
    expect(activeTab('/crimebrands/corridor-echo')).toBe('/menu')
    expect(activeTab('/menu')).toBe('/menu')
  })
})
