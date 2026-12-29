import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { groupResults, searchItems, KIND_LABEL, type SearchItem, type SearchKind } from '../../lib/quickSearch'
import { TO_TOP } from '../../hooks/useScrollMemory'
import { Icon, type IconName } from '../shell/Icon'
import { CLASS_ITEMS, loadSearchItems, PAGE_ITEMS } from './searchData'

const KIND_ICON: Record<SearchKind, IconName> = { page: 'right', character: 'users', class: 'users', crimebrand: 'grid', mode: 'book', tag: 'filter' }
const START_ITEMS = [...CLASS_ITEMS, ...PAGE_ITEMS]

/** หน้าต่างค้นหาด่วน — ↑↓ เลือก · Enter เปิด · Esc ปิด */
export function SearchPalette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<SearchItem[] | null>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    let cancelled = false
    loadSearchItems().then(rows => { if (!cancelled) setItems(rows) })
    return () => { cancelled = true }
  }, [])

  // ล็อกหน้าหลังไม่ให้เลื่อน · ปิดแล้วคืนค่าเดิม (เผื่อเปิดทับ Modal ที่ล็อกไว้แล้ว) และคืนโฟกัส
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      if (previous?.isConnected) previous.focus()
    }
  }, [])

  // ยังไม่พิมพ์ = โชว์คลาสกับเมนูหลักไว้กดไปได้เลย
  const results = useMemo(
    () => (query.trim() ? searchItems([...START_ITEMS, ...(items ?? [])], query) : START_ITEMS),
    [query, items],
  )
  const groups = useMemo(() => groupResults(results), [results])
  const flat = useMemo(() => groups.flatMap(g => g.items), [groups])
  const current = Math.min(active, Math.max(0, flat.length - 1))

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [current, flat])

  const open = (item: SearchItem) => {
    onClose()
    navigate(item.href, { state: TO_TOP })
  }

  // ฟังที่ document ทั้งหน้า — ปุ่มยังใช้ได้แม้โฟกัสหลุดจากช่องค้นหา
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing) return
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(flat.length - 1, current + 1)) }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, current - 1)) }
      else if (e.key === 'Enter' && flat[current] && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        onClose()
        navigate(flat[current].href, { state: TO_TOP })
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [flat, current, onClose, navigate])

  const optionId = (i: number) => `${listId}-opt-${i}`

  // portal ไปที่ body — ถ้าอยู่ใน header (sticky + backdrop-blur) พื้นหลังมืดจะถูกจำกัดแค่ความสูงของ header
  return createPortal(
    <div className="sh sh-sd" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ค้นหาทั้งเว็บ"
        className="sh-sd-in"
        onMouseDown={e => {
          e.stopPropagation()
          // คลิกที่อื่นในหน้าต่าง (ไม่ใช่ช่องค้นหา) ไม่ให้โฟกัสหลุดจากช่องค้นหา
          if (e.target !== inputRef.current) e.preventDefault()
        }}
      >
        <div className="sh-sd-top">
          <label>
            <Icon name="search" />
            <span className="sr-only">ค้นทั้งเว็บ</span>
            <input
              ref={inputRef}
              value={query}
              onChange={e => { setQuery(e.target.value); setActive(0) }}
              placeholder="ค้นตัวละคร เซ็ต โหมด หรือแท็ก"
              autoComplete="off"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={flat.length ? optionId(current) : undefined}
              aria-autocomplete="list"
            />
          </label>
          <button type="button" onClick={onClose}>ปิด</button>
        </div>

        <div ref={listRef} id={listId} role="listbox" aria-label="ผลการค้นหา" className="sh-sd-list">
          {groups.map(g => (
            <div key={g.kind} role="group" aria-label={KIND_LABEL[g.kind]}>
              <h3>{KIND_LABEL[g.kind]}</h3>
              {g.items.map(item => {
                const i = flat.indexOf(item)
                return (
                  <div
                    key={`${item.kind}:${item.href}`}
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === current}
                    className="sh-sd-row"
                    onMouseMove={() => i !== current && setActive(i)}
                    onClick={() => open(item)}
                  >
                    <span className="sh-sd-pic" data-fit={item.kind === 'class' ? 'contain' : undefined}>
                      {item.img ? <img src={item.img} alt="" loading="lazy" /> : <Icon name={KIND_ICON[item.kind]} />}
                    </span>
                    <span>{item.label}</span>
                    {item.sub && <small>{item.sub}</small>}
                  </div>
                )
              })}
            </div>
          ))}
          {query.trim() && flat.length === 0 && <p className="sh-sd-none">{items ? 'ไม่พบผลลัพธ์' : 'กำลังโหลด'}</p>}
        </div>
      </div>
    </div>,
    document.body,
  )
}
