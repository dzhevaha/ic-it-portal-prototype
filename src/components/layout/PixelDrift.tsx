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

export function PixelDrift() {
  return (
    <svg className="pixel-drift" aria-hidden="true" width={COLS * CELL} height={ROWS * CELL} viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`}>
      {PIXELS.map((p, i) => <rect key={i} x={p.x} y={p.y} width={CELL} height={CELL} fill="#ff6d19" fillOpacity={p.o} />)}
    </svg>
  )
}
