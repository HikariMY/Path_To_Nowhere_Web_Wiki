import { describe, expect, it } from 'vitest'
import { isCodeVisible, validateCode, visibleCodes } from './redeemCodes'

const NOW = new Date('2026-11-18T12:00:00+07:00')

describe('validateCode', () => {
  it('trims and accepts a normal code', () => {
    expect(validateCode('  Happy4thAnniv ')).toEqual({ ok: true, code: 'Happy4thAnniv' })
  })

  it('rejects empty, spaced and too-long codes', () => {
    expect(validateCode('   ').ok).toBe(false)
    expect(validateCode('ABC DEF').ok).toBe(false)
    expect(validateCode('A'.repeat(41)).ok).toBe(false)
  })

  it('rejects a code that already exists, ignoring case', () => {
    expect(validateCode('alwaystogether', ['AlwaysTogether']).ok).toBe(false)
  })
})

describe('isCodeVisible / visibleCodes', () => {
  const code = (over: Partial<{ is_active: boolean; expires_at: string | null }>) => ({ is_active: true, expires_at: null, ...over })

  it('shows active codes without an expiry', () => {
    expect(isCodeVisible(code({}), NOW)).toBe(true)
  })

  it('hides inactive and expired codes', () => {
    expect(isCodeVisible(code({ is_active: false }), NOW)).toBe(false)
    expect(isCodeVisible(code({ expires_at: '2026-11-18T04:59:00Z' }), NOW)).toBe(false)
    expect(isCodeVisible(code({ expires_at: '2026-11-18T05:01:00Z' }), NOW)).toBe(true)
  })

  it('keeps the original order', () => {
    const list = [
      { ...code({}), code: 'A' },
      { ...code({ is_active: false }), code: 'B' },
      { ...code({}), code: 'C' },
    ]
    expect(visibleCodes(list, NOW).map(c => c.code)).toEqual(['A', 'C'])
  })
})
