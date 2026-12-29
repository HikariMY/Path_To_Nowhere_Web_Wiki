import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { OBTAIN_LABEL, skinName } from '../../lib/skins'
import { formatDate } from '../../lib/utils'
import type { Character, CharacterSkin } from '../../types/models'
import { FileDialog } from './FileDialog'

interface Look { id: string; name: string; image: string; skin?: CharacterSkin }

export function SkinsSection({ character, skins }: { character: Character; skins: readonly CharacterSkin[] }) {
  const [open, setOpen] = useState<number | null>(null)
  const art = character.portrait_url || character.splash_url
  const looks: Look[] = [
    ...(art ? [{ id: 'default', name: 'ชุดเริ่มต้น', image: art }] : []),
    ...skins.map(s => ({ id: s.id, name: skinName(s), image: s.image_url, skin: s })),
  ]
  const step = (by: number) => setOpen(i => (i === null ? i : (i + by + looks.length) % looks.length))
  const current = open === null ? null : looks[open]
  return (
    <section>
      <h2>สกิน</h2>
      <ul className="cf-skins">
        {looks.map((look, i) => (
          <li key={look.id} className="cf-sheet">
            <button type="button" aria-label={`ดู ${look.name} เต็มจอ`} onClick={() => setOpen(i)}>
              <img src={look.image} alt="" loading="lazy" />
            </button>
            <div>
              <h3>{look.name}</h3>
              {look.skin && look.skin.name_cn && look.skin.name_cn !== look.name && <p lang="zh">{look.skin.name_cn}</p>}
              {look.skin && (
                <p className="cf-soft">
                  {OBTAIN_LABEL[look.skin.obtain]}
                  {look.skin.released_cn && `, เซิร์ฟจีน ${formatDate(look.skin.released_cn, { day: 'numeric', month: 'short', year: 'numeric' })}`}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="cf-soft">
        {skins.length > 0
          ? 'ภาพและชื่อจีนจาก BWIKI คำแปลไทยเป็นของเว็บ ชื่อทางการใน Global อาจต่างออกไป'
          : 'ยังไม่พบสกินอื่นของตัวละครนี้ในคลังภาพของ BWIKI'}
      </p>
      {current && (
        <FileDialog
          wide
          title={current.name}
          onClose={() => setOpen(null)}
          onKeyDown={e => {
            if (e.key === 'ArrowLeft') step(-1)
            if (e.key === 'ArrowRight') step(1)
          }}
        >
          <img className="cf-skin-full" src={current.image} alt={`${character.name} ${current.name}`} />
          {looks.length > 1 && (
            <div className="cf-skin-nav">
              <button type="button" className="cf-btn" aria-label="ชุดก่อนหน้า" onClick={() => step(-1)}><ChevronLeft size={20} /></button>
              <span aria-live="polite">{(open ?? 0) + 1} / {looks.length}</span>
              <button type="button" className="cf-btn" aria-label="ชุดถัดไป" onClick={() => step(1)}><ChevronRight size={20} /></button>
            </div>
          )}
        </FileDialog>
      )}
    </section>
  )
}
