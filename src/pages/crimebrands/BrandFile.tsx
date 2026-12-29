import { Link } from 'react-router-dom'
import { Icon } from '../../components/shell/Icon'
import { Face, Rank } from '../../components/site/cards'
import { Sheet } from '../../components/site/Sheet'
import { hasEffect } from '../../lib/crimebrandList'
import type { SiteCharacter } from '../../lib/siteRoster'
import { CB_PIECE_LABEL, CB_PIECES } from '../../lib/team'
import type { Brand } from './brandData'

const FACES_SHOWN = 24
const MARKED = /(\*?\(?พลังโจมตี [\d.]+%\)?|\[[^\]\n]{1,40}\])/g

/** เน้นชื่อเฉพาะในวงเล็บเหลี่ยมกับค่าพลังโจมตี ตัดเครื่องหมายครอบออก */
function SetBonus({ text }: { text: string }) {
  const parts = text.replace(/\s*-{5,}\s*/g, '\n\n').split(MARKED)
  return <p className="set">{parts.map((p, i) => (i % 2 ? <mark key={i}>{p.replace(/^[*([]+|[)\]]+$/g, '')}</mark> : p))}</p>
}

export function BrandFile({ brand, byId }: { brand: Brand; byId: ReadonlyMap<string, SiteCharacter> }) {
  const users = brand.users.flatMap(id => byId.get(id) ?? [])
  return (
    <article className="cbd">
      <Link className="more back" to="/crimebrands"><Icon name="left" />Crimebrands ทั้งหมด</Link>
      <div className="cbtop">
        <div className="scene">{brand.artwork_url && <img className="bd" src={brand.artwork_url} alt="" />}</div>
        <div className="cbart cut">{brand.artwork_url && <img src={brand.artwork_url} alt={`ภาพ ${brand.name}`} />}</div>
        <div>
          <h2 className="nm1">{brand.name}</h2>
          <div className="meta1"><Rank rank={brand.rank} /><span>{brand.source ?? 'ไม่ระบุที่มา'}</span>{brand.unreleased && <span>ยังไม่มา Global</span>}</div>
        </div>
        <div className="eff">
          <h3 className="h">ผลเมื่อครบเซ็ต</h3>
          {brand.set_bonus ? <SetBonus text={brand.set_bonus} /> : <p className="set">ไม่มีข้อมูล</p>}
        </div>
      </div>

      {brand.note && <Sheet title="คำแนะนำจากทีมงาน" level={3}><p className="pad">{brand.note}</p></Sheet>}

      <Sheet title="ค่าเสริมแต่ละชิ้น" level={3}>
        <table className="pc">
          <thead><tr><th>ชิ้น</th><th>ค่าเสริม</th><th>เริ่ม</th><th>เต็ม</th></tr></thead>
          <tbody>
            {CB_PIECES.map(piece => {
              const effect = brand.effects.find(e => e.piece === piece)
              return (
                <tr key={piece}>
                  <th scope="row">{CB_PIECE_LABEL[piece - 1]}</th>
                  {hasEffect(effect)
                    ? <><td>{effect.name}</td><td className="n soft">{effect.min}</td><td className="n">{effect.max}</td></>
                    : <td className="soft" colSpan={3}>ไม่มีค่าเสริม</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </Sheet>

      <Sheet title={`ตัวละครที่ใช้ในบิลด์แนะนำ ${users.length} คน`} level={3}>
        {users.length === 0 ? <p className="soft pad">ยังไม่มีบิลด์ไหนใช้ชุดนี้</p> : (
          <div className="faces pad">
            {users.slice(0, FACES_SHOWN).map(c => <Link key={c.id} to={`/characters/${c.slug}`}><Face character={c} /><span>{c.name}</span></Link>)}
          </div>
        )}
        {users.length > FACES_SHOWN && <p className="soft small pad">และอีก {users.length - FACES_SHOWN} คน</p>}
      </Sheet>

      {brand.flavors.length > 0 && (
        <Sheet title="เรื่องราว" level={3}>
          <div className="pad">{brand.flavors.map((f, i) => <p key={i} className="soft">{f.text}</p>)}</div>
        </Sheet>
      )}
    </article>
  )
}
