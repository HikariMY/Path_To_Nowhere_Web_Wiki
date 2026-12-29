import { tagKind, tagStyle, type TagKind } from '../../lib/tagHue'

const TAG_PATH: Record<TagKind, string> = {
  damage: 'M5 19 19 5M14 5h5v5M5 14l5 5',
  support: 'M12 5v14M5 12h14',
  control: 'M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M7 17 17 7',
  effect: 'M12 4 20 12 12 20 4 12z',
}

export function TagMark({ tag }: { tag: string }) {
  return <svg className="i tgi" viewBox="0 0 24 24" aria-hidden="true"><path d={TAG_PATH[tagKind(tag)]} /></svg>
}

export function TagChip({ tag, pressed, onClick }: { tag: string; pressed: boolean; onClick: () => void }) {
  return <button type="button" className="chip tg0" style={tagStyle(tag)} aria-pressed={pressed} onClick={onClick}><TagMark tag={tag} />{tag}</button>
}
