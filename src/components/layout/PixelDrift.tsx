import { useEffect, useRef } from 'react'

/**
 * Brand pixel squares for the sidebar background: a solid mass at the bottom that breaks up into
 * single pixels drifting upwards (same motif as the LinkedIn / Facebook covers, but pale).
 *
 * Placement (see .pixel-drift in layout.css): the block sits in the sidebar spacer, its visible part
 * ends at the Settings item and the rest runs under the footer to the bottom edge. On short screens
 * the spacer shrinks, the block keeps its top at the end of the menu and slides down past the bottom
 * edge instead of going under the menu.
 */
const CELL = 24
const COLS = 10 // 240px sidebar
const ROWS = 18 // 432px: ~300px above the footer + the part under it

/** Small seeded PRNG so the pattern is the same on every render and in Figma. */
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Px = { x: number; y: number; o: number }

function build(): Px[] {
  const r = rng(27)
  const out: Px[] = []
  // Jagged skyline of the mass, in rows from the bottom.
  const sky = Array.from({ length: COLS }, (_, c) => 7 + Math.round(1.8 * Math.sin(c * 0.8 + 0.6) + r() * 2))
  for (let c = 0; c < COLS; c++) {
    for (let row = 0; row < ROWS; row++) {
      const y = (ROWS - 1 - row) * CELL
      if (row < sky[c]) {
        if (r() > 0.06) out.push({ x: c * CELL, y, o: 0.06 }) // mass with a few holes
        continue
      }
      const d = row - sky[c] // distance above the mass
      const p = 0.5 * Math.exp(-d / 2.4)
      if (r() < p) out.push({ x: c * CELL, y, o: 0.07 + r() * 0.08 })
    }
  }
  return out
}

const PIXELS = build()

const REACH = 52 // px around the cursor in which squares step aside

/**
 * Hover interaction: squares near the cursor jump one grid cell away from it and settle back when it
 * moves on. Listens on the whole sidebar (menu items sit above the pattern), updates the DOM directly
 * so moving the mouse does not re-render React. Off for touch and reduced-motion users.
 */
export function PixelDrift() {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const svg = ref.current
    const host = svg?.closest('.sidebar') as HTMLElement | null
    if (!svg || !host || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return
    const rects = Array.from(svg.querySelectorAll('rect'))
    let frame = 0, last: { x: number; y: number } | null = null
    const apply = () => {
      frame = 0
      const box = svg.getBoundingClientRect()
      rects.forEach((el, i) => {
        let dx = 0, dy = 0
        if (last) {
          const vx = PIXELS[i].x + CELL / 2 - (last.x - box.left), vy = PIXELS[i].y + CELL / 2 - (last.y - box.top)
          const d = Math.hypot(vx, vy)
          if (d < REACH) { dx = Math.round(vx / (d || 1)) * CELL; dy = Math.round(vy / (d || 1)) * CELL; if (!dx && !dy) dy = -CELL }
        }
        el.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : ''
      })
    }
    const move = (e: PointerEvent) => { last = { x: e.clientX, y: e.clientY }; if (!frame) frame = requestAnimationFrame(apply) }
    const leave = () => { last = null; if (!frame) frame = requestAnimationFrame(apply) }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    return () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); cancelAnimationFrame(frame) }
  }, [])
  return (
    <svg ref={ref} className="pixel-drift" aria-hidden="true" width={COLS * CELL} height={ROWS * CELL} viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`}>
      {PIXELS.map((p, i) => <rect key={i} x={p.x} y={p.y} width={CELL} height={CELL} fill="#ff6d19" fillOpacity={p.o} />)}
    </svg>
  )
}
