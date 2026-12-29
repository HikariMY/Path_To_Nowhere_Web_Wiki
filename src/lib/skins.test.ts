import { describe, expect, it } from 'vitest'
import { parseSkins, skinFormError, skinName, sortSkins } from './skins'

const skin = (over: Record<string, unknown> = {}) => ({
  id: 'a1', name_cn: '燃星之舰', name_th: 'ยานเพลิงดารา', released_cn: '2026-12-09',
  obtain: 'shop', image_url: '/skins/augustus-a1.webp', ...over,
})

describe('parseSkins', () => {
  it('returns an empty list when the column is missing or not an array', () => {
    expect(parseSkins(undefined)).toEqual([])
    expect(parseSkins(null)).toEqual([])
    expect(parseSkins({ id: 'x' })).toEqual([])
  })

  it('skips entries without id, name or a usable picture, and repeated ids', () => {
    const raw = [skin(), skin(), skin({ id: '' }), skin({ id: 'b', name_cn: '', name_th: ' ' }),
      skin({ id: 'c', image_url: '' }), skin({ id: 'd', image_url: 'javascript:alert(1)' }),
      skin({ id: 'e', image_url: '//evil.example/x.png' }), null, 'x']
    expect(parseSkins(raw).map(s => s.id)).toEqual(['a1'])
  })

  it('falls back to "other" and no date when those values are broken', () => {
    const [s] = parseSkins([skin({ obtain: 'gift', released_cn: '2026-02-31' })])
    expect(s.obtain).toBe('other')
    expect(s.released_cn).toBeNull()
  })

  it('puts the newest first and undated last without touching the input', () => {
    const list = parseSkins([skin({ id: 'old', released_cn: '2023-01-01' }), skin({ id: 'none', released_cn: null }), skin({ id: 'new' })])
    expect(list.map(s => s.id)).toEqual(['new', 'old', 'none'])
    const input = [...list].reverse()
    sortSkins(input)
    expect(input[0].id).toBe('none')
  })
})

describe('skinName', () => {
  it('prefers Thai and falls back to Chinese', () => {
    expect(skinName({ name_cn: '共醉', name_th: 'เมาด้วยกัน' })).toBe('เมาด้วยกัน')
    expect(skinName({ name_cn: '共醉', name_th: '' })).toBe('共醉')
  })
})

describe('skinFormError', () => {
  const form = { name_cn: '', name_th: 'ชุด', released_cn: null, obtain: 'shop' as const, image_url: '/skins/x.webp' }
  it('accepts a complete form', () => expect(skinFormError(form)).toBeNull())
  it('asks for a name, a picture and a valid date', () => {
    expect(skinFormError({ ...form, name_th: '' })).toMatch('ชื่อชุด')
    expect(skinFormError({ ...form, image_url: '' })).toMatch('ภาพ')
    expect(skinFormError({ ...form, image_url: 'http://x' })).toMatch('https')
    expect(skinFormError({ ...form, released_cn: '2026-13-01' })).toMatch('วันที่')
  })
})
