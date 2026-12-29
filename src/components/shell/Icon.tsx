// เส้นไอคอนชุดเดียวกันทั้งเว็บหน้าบ้าน (มุมเหลี่ยม เข้ากับดีไซน์)
const PATH = {
  search: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0m16 9-4-4',
  home: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z',
  users: 'M5 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 0 1 0 8M22 21c0-3-1-5-4-6',
  book: 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z',
  menu: 'M4 6h16M4 12h16M4 18h16',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  table: 'M3 5h18v14H3zM3 10h18M3 15h18M10 5v14',
  filter: 'M4 6h16M7 12h10M10 18h4',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  left: 'm15 6-6 6 6 6',
  right: 'm9 6 6 6-6 6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 5 5 9-10',
  x: 'M6 6l12 12M18 6 6 18',
  user: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c0-4 4-7 8-7s8 3 8 7',
  edit: 'M4 20h4L20 8l-4-4L4 16zM13 7l4 4',
} as const

export type IconName = keyof typeof PATH

export function Icon({ name }: { name: IconName }) {
  return <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={PATH[name]} /></svg>
}
