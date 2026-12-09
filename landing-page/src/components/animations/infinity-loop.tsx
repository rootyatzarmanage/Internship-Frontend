import { useEffect, useId, useRef } from 'react'

type Pt = [number, number]
type Face = { a: Pt; b: Pt; sort: number; light: number; ends: Pt[] }
type Win = { x: number; y: number; w: number; s: number }
type Building = { faces: Face[]; roof: Pt[]; wins: Win[]; cl: Pt[]; lift: number; rev: number }

const NAMES = ['DEFINE', 'DESIGN', 'EXECUTE', 'HANDOVER', 'OPERATE', 'MAINTAIN', 'OPTIMIZE', 'RENEW']

const CX = 390
const CY = 200
const R = 130
const S2 = Math.SQRT1_2
const DC = R * Math.SQRT2
const S = R * S2
const ARC = 1.5 * Math.PI * R
const TOT = 4 * R + 2 * ARC
const GAP = 9
const HALF = 32
const WALL = 52
const STEP = 800 // ms per stage: lower is faster
const SEG = TOT / 8
const ORDER = [1, 5, 0, 4, 3, 7, 2, 6] // back to front

/** point on the loop centre line, l = distance along the loop */
function at(l: number): Pt {
  let th: number
  let q: Pt
  l = ((l % TOT) + TOT) % TOT
  if (l < R) q = [-l * S2, -l * S2]
  else if ((l -= R) < ARC) {
    th = -Math.PI / 4 - l / R
    q = [-DC + R * Math.cos(th), R * Math.sin(th)]
  } else if ((l -= ARC) < 2 * R) q = [-S + l * S2, S - l * S2]
  else if ((l -= 2 * R) < ARC) {
    th = (-3 * Math.PI) / 4 + l / R
    q = [DC + R * Math.cos(th), R * Math.sin(th)]
  } else {
    l -= ARC
    q = [S - l * S2, S - l * S2]
  }
  return [CX + q[0], CY + q[1]]
}

function side(l: number, d: number): Pt {
  const a = at(l - 0.5)
  const b = at(l + 0.5)
  const m = at(l)
  const x = b[0] - a[0]
  const y = b[1] - a[1]
  const L = Math.hypot(x, y) || 1
  return [m[0] - (y / L) * d, m[1] + (x / L) * d]
}

/** cut point: both buildings end on parallel lines so the gap is constant */
function cut(lc: number, dir: number, d: number): Pt {
  const a = at(lc - 0.5)
  const b = at(lc + 0.5)
  const m = at(lc)
  let x = b[0] - a[0]
  let y = b[1] - a[1]
  const L = Math.hypot(x, y) || 1
  x /= L
  y /= L
  return [m[0] - y * d + (dir * x * GAP) / 2, m[1] + x * d + (dir * y * GAP) / 2]
}

/** plan point to screen point (seen at an angle) */
const iso = (p: Pt): Pt => [p[0], p[1] * 0.6 + 52 + WALL]

const pts = (a: Pt[], h: number) => a.map((p) => `${p[0].toFixed(1)},${(p[1] - h).toFixed(1)}`).join(' ')

/** centre line the label follows, always running left to right */
function labelLine(i: number): Pt[] {
  const c = i === 0 ? 135 : (i + 0.5) * SEG
  const a: Pt[] = []
  for (let k = 0; k <= 24; k++) a.push(iso(at(c - 70 + (140 * k) / 24)))
  if (a[24][0] < a[0][0]) a.reverse()
  return a
}

function buildGeometry(): Building[] {
  const under = HALF + 10
  const out: Building[] = []

  for (let i = 0; i < 8; i++) {
    let from = i * SEG + GAP / 2
    let to = (i + 1) * SEG - GAP / 2
    if (i === 3) to = 4 * SEG - 3
    if (i === 4) from = 4 * SEG + 3
    if (i === 0) from = under
    if (i === 7) to = TOT - under

    const n = 36
    const A: Pt[] = []
    const B: Pt[] = []
    for (let k = 0; k <= n; k++) {
      const l = from + ((to - from) * k) / n
      A.push(side(l, HALF))
      B.push(side(l, -HALF))
    }
    if (i >= 1 && i !== 4) {
      A[0] = cut(i * SEG, 1, HALF)
      B[0] = cut(i * SEG, 1, -HALF)
    }
    if (i !== 3 && i !== 7) {
      A[n] = cut((i + 1) * SEG, -1, HALF)
      B[n] = cut((i + 1) * SEG, -1, -HALF)
    }

    const ring = A.concat(B.slice().reverse())
    let area = 0
    ring.forEach((p, j) => {
      const q = ring[(j + 1) % ring.length]
      area += p[0] * q[1] - q[0] * p[1]
    })

    const faces: Face[] = []
    let wins: Win[] = []
    let cumLen = 0
    let endA = 0
    let startB = 0
    let endB = 1e9

    ring.forEach((p, j) => {
      const q = ring[(j + 1) % ring.length]
      const ny = (area > 0 ? -1 : 1) * (q[0] - p[0]) // positive = faces the viewer
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      const cum = cumLen
      cumLen += len

      // free ends of the building: windows stay clear of them
      if (j === n) endA = cum
      if (j === n + 1) startB = cum
      if (j === 2 * n + 1) endB = cum
      if (j === n || j === 2 * n + 1) return // the cut itself: no cap face

      if (ny > 0.01) {
        const ip = iso(p)
        const iq = iso(q)
        const ends: Pt[] = []
        if (j === 0 || j === n + 1) ends.push(ip)
        if (j === n - 1 || j === 2 * n) ends.push(iq)
        faces.push({ a: ip, b: iq, sort: (p[1] + q[1]) / 2, light: Math.min(1, ny / len), ends })

        const ww = 5.5 * Math.min(1, (ny / len) * 1.5)
        if (ww >= 1.3) {
          for (let m = Math.ceil(cum / 15); m * 15 < cum + len; m++) {
            const t = (m * 15 - cum) / len
            wins.push({ x: ip[0] + (iq[0] - ip[0]) * t, y: ip[1] + (iq[1] - ip[1]) * t, w: ww, s: m * 15 })
          }
        }
      }
    })

    wins = wins.filter(
      (w) => w.s > 9 && Math.abs(w.s - endA) > 9 && Math.abs(w.s - startB) > 9 && endB - w.s > 9,
    )
    faces.sort((a, b) => a.sort - b.sort)
    out.push({ faces, roof: ring.map(iso), wins, cl: labelLine(i), lift: 0, rev: 0 })
  }
  return out
}

const shade = (t: number) => {
  const v = Math.round(16 + 26 * t)
  return `rgb(${v},${v + 7},${v + 14})`
}

const hex = (c: string) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16))
const mix = (a: string, b: string, t: number) => {
  const x = hex(a)
  const y = hex(b)
  return `rgb(${x.map((v, k) => Math.round(v + (y[k] - v) * t)).join(',')})`
}

type Props = { className?: string }

export default function InfinityLoop({ className }: Props) {
  const ref = useRef<SVGSVGElement>(null)
  const uid = useId().replace(/:/g, '')

  useEffect(() => {
    const svg = ref.current
    if (!svg) return

    const buildings = buildGeometry()
    const start = performance.now()
    const view = { w: 780 } // rendered width, updated by the ResizeObserver below

    const draw = (now: number) => {
      const step = Math.floor(Math.max(0, now - start) / STEP) % 10 // 8 rise one by one, then a hold
      const active = step < 8 ? step : -1
      let h = ''

      ORDER.forEach((i) => {
        const b = buildings[i]
        const white = i < 4
        b.lift += ((i === active ? 11 : 0) - b.lift) * 0.22
        b.rev += ((step >= i ? 1 : 0) - b.rev) * 0.22
        const tall = WALL + b.lift
        // buildings start grey and take their colour as they are revealed
        const roof = mix('#39424d', white ? '#e9edf1' : '#0a86bd', b.rev)
        const glass = mix('#46505c', white ? '#e3eaf2' : '#1fb2f5', b.rev)

        h += `<g>`
        b.faces.forEach((f) => {
          h += `<polygon points="${pts([f.a, f.b], 0)} ${pts([f.b, f.a], tall)}" fill="${shade(f.light)}" stroke="${shade(f.light)}" stroke-width=".8"/>`
          h += `<line x1="${f.a[0]}" y1="${f.a[1]}" x2="${f.b[0]}" y2="${f.b[1]}" stroke="#59626d" stroke-width="1.5"/>`
          f.ends.forEach((e) => {
            h += `<line x1="${e[0].toFixed(1)}" y1="${e[1].toFixed(1)}" x2="${e[0].toFixed(1)}" y2="${(e[1] - tall).toFixed(1)}" stroke="#8a93a0" stroke-width="2.5"/>`
          })
          h += `<line x1="${f.a[0]}" y1="${f.a[1] - tall}" x2="${f.b[0]}" y2="${f.b[1] - tall}" stroke="#2d3844" stroke-width="2"/>`
        })
        b.wins.forEach((p) => {
          ;[10, 31].forEach((dy) => {
            h += `<rect x="${(p.x - p.w / 2).toFixed(1)}" y="${(p.y - tall + dy).toFixed(1)}" width="${p.w.toFixed(1)}" height="11" fill="${glass}"/>`
          })
        })
        h += `<polygon points="${pts(b.roof, tall)}" fill="${roof}" stroke="#8a93a0" stroke-width="2.5" stroke-linejoin="round"/></g>`
      })

      // labels follow the curve of each roof
      // labels grow a little on small screens and are hidden when the loop is too small to read them
      const showLabels = view.w >= 400
      const fs = Math.min(14, Math.max(11, 8 / ((view.w || 780) / 780)))
      buildings.forEach((b, i) => {
        const tl = WALL + b.lift
        const d = 'M' + b.cl.map((p) => `${p[0].toFixed(1)},${(p[1] - tl + 4).toFixed(1)}`).join(' L')
        h += `<path id="${uid}-tp${i}" d="${d}" fill="none"/>`
        h += `<text text-anchor="middle" font-size="${fs.toFixed(1)}" font-weight="700" letter-spacing="1" pointer-events="none" fill-opacity="${showLabels ? b.rev.toFixed(2) : 0}" fill="${i < 4 ? '#0b1116' : '#fff'}"><textPath href="#${uid}-tp${i}" startOffset="50%" text-anchor="middle">${NAMES[i]}</textPath></text>`
      })

      ;[
        ['PIM', CX - DC, '#fff'],
        ['AIM', CX + DC, '#08a9ed'],
      ].forEach(([label, x, fill]) => {
        h += `<text x="${x}" y="200" text-anchor="middle" font-weight="400" letter-spacing="2" font-size="24" fill="${fill}">${label}</text>`
      })

      svg.innerHTML = h
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ro = new ResizeObserver(([e]) => {
      view.w = e.contentRect.width
      if (reduce) draw(start + STEP * 8.5)
    })
    ro.observe(svg)

    // reduced motion: show the finished loop, no animation
    if (reduce) {
      buildings.forEach((b) => (b.rev = 1))
      draw(start + STEP * 8.5)
      return () => ro.disconnect()
    }

    let raf = 0
    const loop = (now: number) => {
      draw(now)
      raf = requestAnimationFrame(loop)
    }
    draw(start)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [uid])

  return (
    <svg
      ref={ref}
      viewBox="0 36 780 300"
      role="img"
      aria-label="Eight buildings in an infinity shape: Define, Design, Execute, Handover, Operate, Maintain, Optimize, Renew"
      className={className}
      style={{ fontFamily: 'inherit' }}
    />
  )
}