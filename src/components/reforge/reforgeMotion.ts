// ============================================================
// การเคลื่อนไหวของต้นไม้ Reforge
// พลังงานวิ่งจากเครื่องหมายขั้นไปที่โหนด แล้วโหนดจึงติดไฟ
// ใช้ Web Animations กับ element ชั่วคราวที่ลบตัวเอง ไม่แตะ state ของ React
// ============================================================

const EASE_OUT = 'cubic-bezier(.2,.8,.2,1)'
const TRAVEL_MS = 260
const SPARKS = 7
export const STAGGER_MS = 70

type Point = [number, number]

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const centre = (el: Element, tree: Element): Point => {
  const a = el.getBoundingClientRect()
  const b = tree.getBoundingClientRect()
  return [a.left - b.left + tree.scrollLeft + a.width / 2, a.top - b.top + a.height / 2]
}

function spawn(tree: Element, kind: string, [x, y]: Point, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const el = document.createElement('i')
  el.className = `rf-fx rf-fx-${kind}`
  el.setAttribute('aria-hidden', 'true')
  el.style.left = `${x}px`
  el.style.top = `${y}px`
  tree.append(el)
  const done = () => el.remove()
  el.animate(frames, { fill: 'forwards', ...options }).finished.then(done, done)
}

/** โหนดเพิ่งเปิด */
export function strike(tree: Element, node: Element, wait = 0) {
  const disc = node.querySelector('.rf-disc')
  const mark = node.closest('.rf-stage')?.querySelector('.rf-mark b')
  if (!disc || !mark || still()) return
  const at = centre(disc, tree)
  const from = centre(mark, tree)
  const delay = wait + TRAVEL_MS

  spawn(tree, 'orb', at, [
    { transform: `translate(${from[0] - at[0]}px,${from[1] - at[1]}px) scale(.5)`, opacity: 0 },
    { opacity: 1, offset: 0.15 },
    { transform: 'translate(0,0) scale(1.15)', opacity: 1 },
  ], { duration: TRAVEL_MS, delay: wait, easing: 'cubic-bezier(.5,0,.8,.6)' })
  const unlit = { filter: 'grayscale(1) brightness(.55)' }
  disc.animate([unlit, unlit], { duration: delay, fill: 'backwards' })
  disc.animate(
    [{ transform: 'scale(.86)' }, { transform: 'scale(1.2)', offset: 0.35 }, { transform: 'scale(1)' }],
    { duration: 420, delay, easing: EASE_OUT },
  )
  spawn(tree, 'ring', at,
    [{ transform: 'scale(.6)', opacity: 0.95 }, { transform: 'scale(2.1)', opacity: 0 }],
    { duration: 520, delay, easing: EASE_OUT })
  for (let i = 0; i < SPARKS; i++) {
    const angle = (i / SPARKS) * Math.PI * 2 + 0.4
    const reach = 44 + (i % 3) * 9
    spawn(tree, 'spark', at, [
      { transform: `rotate(${angle}rad) translateX(18px)`, opacity: 1 },
      { transform: `rotate(${angle}rad) translateX(${reach}px) scaleX(.2)`, opacity: 0 },
    ], { duration: 460, delay, easing: EASE_OUT })
  }
}

/** โหนดเพิ่งปิด */
export function release(node: Element) {
  if (still()) return
  node.querySelector('.rf-disc')?.animate(
    [{ transform: 'scale(1.08)', filter: 'brightness(1.7)' }, { transform: 'scale(.88)' }, { transform: 'scale(1)', filter: 'none' }],
    { duration: 300, easing: EASE_OUT },
  )
}

/** กดเครื่องหมายขั้น — คลื่นแผ่ออกจากกลาง */
export function wave(tree: Element, stage: Element) {
  const mark = stage.querySelector('.rf-mark b')
  if (!mark || still()) return
  const at = centre(mark, tree)
  for (const delay of [0, 130]) {
    spawn(tree, 'ring', at,
      [{ transform: 'scale(.5)', opacity: 0.9 }, { transform: 'scale(3.4)', opacity: 0 }],
      { duration: 700, delay, easing: EASE_OUT })
  }
  stage.querySelectorAll('.rf-disc').forEach((disc, i) => disc.animate(
    [{ transform: 'none' }, { transform: 'translateY(-6px) scale(1.06)' }, { transform: 'none' }],
    { duration: 380, delay: 80 + i * 45, easing: EASE_OUT },
  ))
}

/** เปิดหน้า — เส้นพลังงานลากผ่านทีละขั้น โหนดผุดตาม */
export function enter(tree: Element) {
  if (still()) return
  tree.querySelectorAll('.rf-stage').forEach((stage, i) => {
    stage.querySelector('.rf-mark')?.animate(
      [{ clipPath: 'inset(-20px 100% -20px -7px)' }, { clipPath: 'inset(-20px -7px -20px -7px)' }],
      { duration: 260, delay: i * 200, easing: 'linear', fill: 'backwards' },
    )
    stage.querySelectorAll('.rf-node').forEach((node, j) => node.animate(
      [{ opacity: 0, transform: 'translateY(10px) scale(.8)' }, { opacity: 1, transform: 'none' }],
      { duration: 420, delay: 160 + i * 200 + j * 50, easing: EASE_OUT, fill: 'backwards' },
    ))
  })
}
