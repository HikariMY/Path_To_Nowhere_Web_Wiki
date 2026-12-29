import { Link } from 'react-router-dom'
import { Face } from '../../components/site/cards'
import { Icon } from '../../components/shell/Icon'
import { useCopyCode, useRedeemCodes } from '../../hooks/useRedeemCodes'
import { shortDate } from '../../lib/eventBoard'
import { OFFICIAL_ACCOUNT, OFFICIAL_URL, postTime, postUrl } from '../../lib/officialPosts'
import type { SiteCharacter } from '../../lib/siteRoster'
import type { OfficialPostRow } from '../../types/database.types'
import type { HomeData } from './homeData'

export function PostFeed({ posts, byId }: { posts: readonly OfficialPostRow[]; byId: ReadonlyMap<string, SiteCharacter> }) {
  return (
    <section className="sheet xf" aria-labelledby="official-posts">
      <header>
        <h2 id="official-posts">Path to Nowhere บน X</h2>
        <a className="more" href={OFFICIAL_URL} target="_blank" rel="noopener noreferrer">@{OFFICIAL_ACCOUNT}<Icon name="right" /></a>
      </header>
      {posts.length === 0 ? <p className="pad soft">ยังไม่มีโพสต์ที่สรุปไว้</p> : (
        <ul>
          {posts.map(post => {
            const who = post.character_id ? byId.get(post.character_id) : undefined
            const at = postTime(post.id)
            return (
              <li key={post.id}>
                <a href={postUrl(post.id)} target="_blank" rel="noopener noreferrer">
                  {who ? <Face character={who} /> : <span className="face xi" aria-hidden="true">X</span>}
                  <span>{at !== null && <span className="tag">{shortDate(at)}</span>}{post.summary}</span>
                </a>
              </li>
            )
          })}
        </ul>
      )}
      <p className="soft xn">สรุปเป็นไทยโดยเว็บ กดแต่ละข้อเพื่ออ่านโพสต์จริง</p>
    </section>
  )
}

function Codes() {
  const codes = useRedeemCodes()
  const copy = useCopyCode()
  return (
    <section className="sheet codes1">
      <header><h2>โค้ดแลกของ</h2></header>
      {codes === null || codes.length === 0
        ? <p className="pad soft">{codes ? 'ตอนนี้ไม่มีโค้ดที่ใช้ได้' : 'กำลังโหลด'}</p>
        : (
          <ul>
            {codes.map(c => (
              <li key={c.id}>
                <button type="button" aria-label={`คัดลอกโค้ด ${c.code}`} onClick={() => copy(c.code)}>
                  <span>{c.code}{c.reward && <span className="tag">{c.reward}</span>}</span><Icon name="copy" />
                </button>
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}

export function CodesAndShortcuts({ data }: { data: HomeData }) {
  return (
    <section className="wrap sec1">
      <div className="desk">
        <Codes />
        <nav className="go1" aria-label="ทางลัด">
          <Link to="/crimebrands">
            {data.brandArt && <img src={data.brandArt} alt="" loading="lazy" />}
            <span><strong>Crimebrands</strong>{data.brandCount > 0 && <span>{data.brandCount} ชุด</span>}</span>
          </Link>
          <Link to="/modes">
            <img src="/modes/oblivion-pit.webp" alt="" loading="lazy" />
            <span><strong>ไกด์โหมด</strong>{data.modeCount > 0 && <span>{data.modeCount} โหมด</span>}</span>
          </Link>
        </nav>
      </div>
    </section>
  )
}
