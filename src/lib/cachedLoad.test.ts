import { describe, expect, it, vi } from 'vitest'
import { cachedLoad } from './cachedLoad'

describe('cachedLoad', () => {
  it('ใช้ผลเดิมจนหมดอายุ แล้วโหลดใหม่', async () => {
    let now = 0
    const load = vi.fn(async () => now)
    const read = cachedLoad(load, 100, () => now)
    await read()
    now = 99
    expect(await read()).toBe(0)
    now = 100
    expect(await read()).toBe(100)
    expect(load).toHaveBeenCalledTimes(2)
  })
  it('โหลดพลาดไม่จำ และ clear ลืมผลเดิม', async () => {
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('ok')
    const read = cachedLoad(load)
    await expect(read()).rejects.toThrow('offline')
    expect(await read()).toBe('ok')
    read.clear()
    await read()
    expect(load).toHaveBeenCalledTimes(3)
  })
})
