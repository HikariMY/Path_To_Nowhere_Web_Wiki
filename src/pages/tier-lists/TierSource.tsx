import { Sheet } from '../../components/site/Sheet'
import { TierLegend } from '../../components/tier-lists/TierParts'
import { safeHttpUrl } from '../../lib/tierList'
import type { TierListMeta } from '../../types'

/** ความหมายเครื่องหมายและเครดิตต้นฉบับ */
export function TierSource({ meta, official }: { meta: TierListMeta; official: boolean }) {
  const url = safeHttpUrl(meta.source?.url)
  const original = safeHttpUrl(meta.source?.original_url)
  const source = official && url ? meta.source : null
  if (meta.legend.length === 0 && !source) return null
  return (
    <div className="tsrc">
      {meta.legend.length > 0 && <Sheet title="ความหมายเครื่องหมาย"><div className="pad"><TierLegend keys={meta.legend} /></div></Sheet>}
      {source && url && (
        <Sheet title="ต้นฉบับ">
          <div className="pad">
            <a className="src" href={url} target="_blank" rel="noopener noreferrer">
              {source.title}<span className="tag">โดย {[source.author, source.date].filter(Boolean).join(', ')}</span>
            </a>
            {original && <a className="src" href={original} target="_blank" rel="noopener noreferrer">โพสต์ต้นฉบับ</a>}
            <p className="small soft">ทีมงานจัดตำแหน่งและเขียนหมายเหตุเอง ไม่ได้นำภาพต้นฉบับมาแสดงซ้ำ</p>
          </div>
        </Sheet>
      )}
    </div>
  )
}
