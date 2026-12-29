import { describe, expect, it } from 'vitest'
import { describeSkill, fillLevel, levelRows, levelSlotValues, levelText, parseInline, skillKind, splitSections, type SkillSection } from './skillText'

const plain = (s: SkillSection) => s.body.map(b => b.text).join('')
const nums = (s: SkillSection) => s.body.filter(b => b.kind === 'num').map(b => b.text)

describe('levelSlotValues', () => {
  it('takes the last percentage of each part', () => {
    expect(levelSlotValues('128%, 256%, 512%')).toEqual(['128%', '256%', '512%'])
    expect(levelSlotValues('ตัวคูณเพิ่มขึ้นเป็น 400% | 25%')).toEqual(['400%', '25%'])
    expect(levelSlotValues('เพิ่มอีก 3 ครั้ง')).toEqual(['3'])
    expect(levelSlotValues('')).toEqual([])
  })
})

describe('levelText', () => {
  it('uses the last level that had a value', () => {
    expect(levelText(['10%', '', '20%'], 2)).toBe('10%')
    expect(levelText(['', '', '20%'], 2)).toBe('')
    expect(levelText(undefined, 5)).toBe('')
  })
})

describe('fillLevel', () => {
  const levels = ['อัตราส่วนเพิ่มขึ้นเป็น 180%', ...Array(8).fill(''), 'อัตราส่วนเพิ่มขึ้นเป็น 360%']

  it('swaps the written level 10 number for the chosen level', () => {
    const { sections } = describeSkill({ description: 'สร้างความเสียหาย *(พลังโจมตี 360%)', levels }, 1)
    expect(nums(sections[0])).toEqual(['(พลังโจมตี 180%)'])
  })

  it('never takes the tail of a longer number', () => {
    expect(describeSkill({ description: 'ได้ 120% แล้ว 20%', levels: ['10%', ...Array(8).fill(''), '20%'] }, 1).sections.map(plain))
      .toEqual(['ได้ 120% แล้ว 10%'])
  })

  it('keeps the text and says so when the numbers do not match', () => {
    const view = describeSkill({ description: 'โจมตี 99%', levels }, 1)
    expect(plain(view.sections[0])).toBe('โจมตี 99%')
    expect(view.unscaled).toBe(true)
    expect(describeSkill({ description: 'โจมตี 99%', levels }, 10).unscaled).toBe(false)
    expect(describeSkill({ description: 'โจมตี 99%', levels: undefined }, 1).unscaled).toBe(false)
  })

  it('supports the author-placed slots', () => {
    expect(parseInline(fillLevel('ได้ [[พลังโจมตี {1}]] และ {2}', ['10%, 5%'], 1).text))
      .toEqual([{ kind: 'text', text: 'ได้ ' }, { kind: 'num', text: 'พลังโจมตี 10%' }, { kind: 'text', text: ' และ 5%' }])
  })
})

describe('splitSections', () => {
  it('turns definition paragraphs into effects and keeps attached lines', () => {
    const s = splitSections('ข้อความหลัก [Stun]\nบรรทัดสอง\n\n[Stun] : ขยับไม่ได้\nนาน 4 วินาที\n\nท้าย')
    expect(s.map(x => x.kind)).toEqual(['text', 'effect', 'text'])
    expect(s[1]).toMatchObject({ name: 'Stun', scaled: false })
    expect(plain(s[1])).toBe('ขยับไม่ได้\nนาน 4 วินาที')
    expect(plain(s[2])).toBe('ท้าย')
  })

  it('accepts full-width colons, bullets, a note in brackets and separator lines', () => {
    const s = splitSections('ก\n----------\n[Fire Rune]：ข\n==========\n• [Burn]: ค\n[Hydration] (40 Energy): ง')
    expect(s.map(x => (x.kind === 'effect' ? `${x.name}|${x.note}` : 'text'))).toEqual(['text', 'Fire Rune|', 'Burn|', 'Hydration|40 Energy'])
  })

  it('leaves a sentence that only starts with a term alone', () => {
    expect(splitSections('[Tigersprint] ไม่สามารถบล็อกได้')[0].kind).toBe('text')
  })

  it('fills level values that sit inside an effect and marks it as scaled', () => {
    const levels = ['[Bear] เพิ่มเป็น 62% , [Clock] เพิ่มเป็น 93%', ...Array(8).fill(''), '[Bear] เพิ่มเป็น 124% , [Clock] เพิ่มเป็น 187%']
    const { sections } = describeSkill({ description: 'อัญเชิญ [Bear]\n\n[Bear]: ได้ *(พลังโจมตี 124%)\n\n[Clock]: ได้ *(พลังโจมตี 187%)\n\n[Taunt]: บังคับโจมตี', levels }, 1)
    expect(sections.slice(1).map(s => s.kind === 'effect' && [s.name, s.scaled, nums(s)[0]])).toEqual([
      ['Bear', true, '(พลังโจมตี 62%)'], ['Clock', true, '(พลังโจมตี 93%)'], ['Taunt', false, undefined],
    ])
  })

  it('returns nothing for empty text', () => expect(splitSections('')).toEqual([]))
})

describe('levelRows', () => {
  it('splits named values and gives up on a plain sentence', () => {
    expect(levelRows('[A] เป็น 62% , [B] เป็น 93%')).toEqual([{ name: 'A', value: 'เป็น 62%' }, { name: 'B', value: 'เป็น 93%' }])
    expect(levelRows('เพิ่มเป็น 62%, 93%')).toEqual([])
  })
})

describe('skillKind', () => {
  it('reads Thai and English tags', () => {
    expect(skillKind(['โจมตีปกติ'])).toBe('normal')
    expect(skillKind(['Ultimate', '20 Energy'])).toBe('ultimate')
    expect(skillKind(['สกิลติดตัว 1 (Passive 1)'])).toBe('passive')
    expect(skillKind(undefined)).toBe('passive')
  })
})
