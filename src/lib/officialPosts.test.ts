import { describe, expect, it } from 'vitest'
import { newestFirst, parsePostLink, postTime, postUrl } from './officialPosts'

describe('parsePostLink', () => {
  it('รับลิงก์ x.com และ twitter.com ของบัญชีทางการ', () => {
    const id = '2137745429622132793'
    for (const link of [postUrl(id), `https://twitter.com/pathtonowhereen/status/${id}?s=20`, ` https://x.com/PathtoNowhereEN/status/${id}/photo/1 `]) {
      expect(parsePostLink(link)).toEqual({ ok: true, id })
    }
  })
  it('ไม่รับบัญชีอื่นหรือลิงก์อื่น', () => {
    expect(parsePostLink('https://x.com/someone/status/2137745429622132793').ok).toBe(false)
    expect(parsePostLink('https://x.com.evil.example/PathtoNowhereEN/status/2137745429622132793').ok).toBe(false)
    expect(parsePostLink('javascript:alert(1)').ok).toBe(false)
  })
})

describe('เวลาโพสต์', () => {
  it('ถอดเวลาจากเลขโพสต์', () => {
    expect(new Date(postTime('2137398137673453729') ?? 0).toISOString().slice(0, 19)).toBe('2026-12-28T04:00:01')
    expect(postTime('abc')).toBeNull()
  })
  it('เรียงใหม่ไปเก่า', () => {
    expect(newestFirst([{ id: '2135208716144402604' }, { id: '2137745429622132793' }]).map(p => p.id)[0]).toBe('2137745429622132793')
  })
})
