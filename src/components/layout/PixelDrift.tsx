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

/** Small seeded PRNG. The seed is picked once per page load, so the pattern is new on every load but stays put while you navigate. */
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
  const r = rng(Math.floor(Math.random() * 2 ** 31))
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

/** Grid lookup: occupied[col][row from top] → index in PIXELS. */
const OCCUPIED: (number | undefined)[][] = Array.from({ length: COLS }, () => [])
PIXELS.forEach((p, i) => { OCCUPIED[p.x / CELL][p.y / CELL] = i })

/**
 * Hover interaction. When the cursor is over a square, that square and the ones stacked on top of it
 * (up to the first empty cell) lift by one cell — neighbours are pushed up, nothing overlaps. When the
 * cursor moves off, they drop back into place. Hit-testing uses the original grid, so a lifted stack
 * stays up while the cursor stays in that cell. Listens on the whole sidebar (menu items sit above the
 * pattern) and updates the DOM directly, no React re-renders. Touch is ignored per event (not via
 * `hover: hover`, which is false on Windows touch laptops); with reduced motion the squares move without animation.
 */
export function PixelDrift() {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const svg = ref.current
    const host = svg?.closest('.sidebar') as HTMLElement | null
    if (!svg || !host) return
    const rects = Array.from(svg.querySelectorAll('rect'))
    let lifted = new Set<number>(), key = ''
    const update = (x: number | null, y: number | null) => {
      const box = svg.getBoundingClientRect()
      const col = x === null ? -1 : Math.floor((x - box.left) / CELL), row = y === null ? -1 : Math.floor((y - box.top) / CELL)
      const k = `${col}:${row}`
      if (k === key) return
      key = k
      const next = new Set<number>()
      if (OCCUPIED[col]?.[row] !== undefined) for (let r = row; r >= 0 && OCCUPIED[col][r] !== undefined; r--) next.add(OCCUPIED[col][r]!)
      lifted.forEach(i => { if (!next.has(i)) { rects[i].classList.remove('up'); rects[i].style.transform = '' } })
      next.forEach(i => { if (!lifted.has(i)) { rects[i].classList.add('up'); rects[i].style.transform = `translateY(-${CELL}px)` } })
      lifted = next
    }
    const move = (e: PointerEvent) => { if (e.pointerType !== 'touch') update(e.clientX, e.clientY) }
    const leave = () => update(null, null)
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', leave)
    return () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave) }
  }, [])
  return (
    <svg ref={ref} className="pixel-drift" aria-hidden="true" width={COLS * CELL} height={ROWS * CELL} viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`}>
      {PIXELS.map((p, i) => <rect key={i} x={p.x} y={p.y} width={CELL} height={CELL} fill="#ff6d19" fillOpacity={p.o} />)}
    </svg>
  )
}
