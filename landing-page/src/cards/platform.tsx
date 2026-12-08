import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

const platformFeatures = [
  { title: 'Project Management', text: 'Workspaces, projects, tasks, approvals and progress.' },
  { title: 'Information Management', text: 'Documents, decisions, revisions and audit trails.' },
  { title: 'BIM & Open BIM', text: 'Connect models and structured information to project and asset records.' },
  { title: 'Procurement & Commercial', text: 'Bring quantities, procurement and project financial records together.' },
  { title: 'Asset Management', text: 'Carry equipment, manuals, warranties and work orders into operation.' },
]

const sheetNames = ['Project Management', 'Information Management', 'BIM & Open BIM', 'Procurement & Commercial', 'Asset Management']
const INTERVAL = 4000
const TOUCH_RESUME = 6000

const ACCENT = '#08a9ed'
const LINE = '#e8e4d8'
const GREY = 'rgba(255,255,255,0.5)'
const MUTED = 'rgba(255,255,255,0.6)'
const DIV = 'rgba(255,255,255,0.35)'
const PAPER = '#0f0f0f'

const dly = (s: number) => ({ '--d': `${s}s` }) as CSSProperties

function Defs() {
  return (
    <defs>
      <pattern id="grid" width={20} height={20} patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,0.04)" />
      </pattern>
      <pattern id="hd" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={7} height={7} fill="rgba(8,169,237,0.14)" />
        <line x1={0} y1={0} x2={0} y2={7} stroke={ACCENT} strokeWidth={1.8} />
      </pattern>
      <pattern id="hl" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={7} height={7} fill="rgba(8,169,237,0.06)" />
        <line x1={0} y1={0} x2={0} y2={7} stroke={ACCENT} strokeWidth={1.6} strokeOpacity={0.4} />
      </pattern>
      <pattern id="hg" width={7} height={7} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={7} height={7} fill="rgba(255,255,255,0.03)" />
        <line x1={0} y1={0} x2={0} y2={7} stroke="rgba(255,255,255,0.35)" strokeWidth={1.4} />
      </pattern>
    </defs>
  )
}

function Tick({ x, y, color = ACCENT }: { x: number; y: number; color?: string }) {
  return <line x1={x - 3} y1={y + 3} x2={x + 3} y2={y - 3} stroke={color} strokeWidth={1.2} />
}

function HDim({ x1, x2, y, label, color = ACCENT, below = false }: { x1: number; x2: number; y: number; label: string; color?: string; below?: boolean }) {
  return (
    <g className="bp-fade">
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={1} />
      <Tick x={x1} y={y} color={color} />
      <Tick x={x2} y={y} color={color} />
      <text x={(x1 + x2) / 2} y={below ? y + 14 : y - 6} textAnchor="middle" fill={color} fontSize={11}>{label}</text>
    </g>
  )
}

function VDim({ x, y1, y2, label, color = ACCENT }: { x: number; y1: number; y2: number; label: string; color?: string }) {
  const tx = x - 8
  const cy = (y1 + y2) / 2
  return (
    <g className="bp-fade">
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={1} />
      <Tick x={x} y={y1} color={color} />
      <Tick x={x} y={y2} color={color} />
      <text x={tx} y={cy} textAnchor="middle" fill={color} fontSize={11} transform={`rotate(-90 ${tx} ${cy})`}>{label}</text>
    </g>
  )
}

/** panel heading, text only (x is shifted so it lines up with the content below it) */
function PanelHead({ cx, cy, label }: { cx: number; cy: number; label: string }) {
  return (
    <text x={cx - 12} y={cy + 4} fill="rgba(255,255,255,0.85)" fontSize={14} fontWeight={600}>
      {label}
    </text>
  )
}

/** a connector that draws itself */
function Flow({ d, delay = 0, width = 1.6, opacity = 0.6 }: { d: string; delay?: number; width?: number; opacity?: number }) {
  return (
    <g style={dly(delay)}>
      <path d={d} pathLength={1} className="bp-draw" fill="none" stroke={ACCENT} strokeOpacity={opacity} strokeWidth={width} />
    </g>
  )
}

/** outlined tags; `left` starts them at x instead of centring them on x */
function Chips({ cx, y, items, delay = 1, left = false }: { cx: number; y: number; items: string[]; delay?: number; left?: boolean }) {
  const widths = items.map((t) => t.length * 6 + 16)
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 6
  let x = left ? cx : cx - total / 2
  return (
    <g className="bp-fade" style={dly(delay)}>
      {items.map((t, i) => {
        const g = (
          <g key={t}>
            <rect x={x} y={y} width={widths[i]} height={18} fill="none" stroke={ACCENT} strokeOpacity={0.7} />
            <text x={x + widths[i] / 2} y={y + 12.5} textAnchor="middle" fill={ACCENT} fontSize={10}>{t}</text>
          </g>
        )
        x += widths[i] + 6
        return g
      })}
    </g>
  )
}

const K = 0.9, OX = 250, OY = 292
const SX = 180, SY = 120 // plan size
const H = 34, T = 5 // storey height, slab thickness
const LEVELS = 6
const COLS: [number, number][] = [0, 60, 120, 180].flatMap((x) => [0, 60, 120].map((y) => [x, y] as [number, number]))
const ELEV = ['+0.00', '+3.60', '+7.20', '+10.80', '+14.40', '+18.00', '+21.60']

const pr = (x: number, y: number, z: number): [number, number] => [OX + (x - y) * 0.866 * K, OY + (x + y) * 0.5 * K - z * K]
const P = (x: number, y: number, z: number) => pr(x, y, z).map((n) => n.toFixed(1)).join(' ')
const pts = (a: [number, number, number][]) => a.map(([x, y, z]) => pr(x, y, z).map((n) => n.toFixed(1)).join(',')).join(' ')
const top = (z: number) => pts([[0, 0, z], [SX, 0, z], [SX, SY, z], [0, SY, z]])
const off = (k: number) => 10 - 8 * k
const RX = pr(SX, 0, 0)[0]
const ry = (k: number) => pr(SX, 0, k * H)[1]

function faces(k: number): [string, string] {
  const z0 = (k - 1) * H
  const z1 = k * H - T
  return [
    pts([[0, SY, z0], [SX, SY, z0], [SX, SY, z1], [0, SY, z1]]),
    pts([[SX, 0, z0], [SX, SY, z0], [SX, SY, z1], [SX, 0, z1]]),
  ]
}

function Facade({ k, d }: { k: number; d: number }) {
  const z0 = (k - 1) * H
  const z1 = k * H - T
  const [left, right] = faces(k)
  const glass = (lit: boolean, isLeft: boolean) =>
    lit ? (isLeft ? 'rgba(8,169,237,0.38)' : 'rgba(8,169,237,0.26)') : isLeft ? 'rgba(8,169,237,0.13)' : 'rgba(8,169,237,0.07)'
  return (
    <g className="bp-facade">
      <g className="bp-fade" style={dly(d + 0.25)}>
        <polygon points={left} fill="#101c26" stroke={LINE} strokeOpacity={0.55} strokeWidth={1} />
        <polygon points={right} fill="#0a1118" stroke={LINE} strokeOpacity={0.55} strokeWidth={1} />
        {Array.from({ length: 12 }, (_, i) => {
          const x = i * 15
          if (k === 1 && i === 6) {
            // entrance
            return (
              <polygon
                key={`l${i}`}
                points={pts([[x + 1, SY, z0], [x + 14, SY, z0], [x + 14, SY, z0 + 20], [x + 1, SY, z0 + 20]])}
                fill="rgba(8,169,237,0.3)"
                stroke={ACCENT}
                strokeOpacity={0.4}
                strokeWidth={0.7}
              />
            )
          }
          return (
            <polygon
              key={`l${i}`}
              points={pts([[x + 3, SY, z0 + 7], [x + 12, SY, z0 + 7], [x + 12, SY, z1 - 6], [x + 3, SY, z1 - 6]])}
              fill={glass((k * 7 + i * 3) % 5 === 0, true)}
              stroke={ACCENT}
              strokeOpacity={0.4}
              strokeWidth={0.7}
            />
          )
        })}
        {Array.from({ length: 8 }, (_, i) => {
          const y = i * 15
          return (
            <polygon
              key={`r${i}`}
              points={pts([[SX, y + 3, z0 + 7], [SX, y + 12, z0 + 7], [SX, y + 12, z1 - 6], [SX, y + 3, z1 - 6]])}
              fill={glass((k * 5 + i * 2) % 4 === 0, false)}
              stroke={ACCENT}
              strokeOpacity={0.4}
              strokeWidth={0.7}
            />
          )
        })}
      </g>
    </g>
  )
}

function Level({ k, explode }: { k: number; explode: boolean }) {
  const z = k * H
  const d = k * 0.12
  const [lx, ly] = pr(0, SY, z)
  const beams = [60, 120].map((x) => `M${P(x, 0, z)}L${P(x, SY, z)}`).join('') + `M${P(0, 60, z)}L${P(SX, 60, z)}`
  return (
    <g className="bp-lvl" style={{ transform: `translateY(${explode ? off(k) : 0}px)` }}>
      <g fill="none" stroke={LINE} strokeLinecap="round">
        {k > 0 &&
          COLS.map(([x, y]) => {
            const [x1, y1] = pr(x, y, z - H)
            const [x2, y2] = pr(x, y, z - T)
            return <line key={`${x}-${y}`} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={2.4} strokeOpacity={0.6} pathLength={1} className="bp-draw" style={dly(d)} />
          })}
      </g>
      {k > 0 && <Facade k={k} d={d} />}
      {k === LEVELS && (
        <>
          <polygon points={top(z)} fill="rgba(255,255,255,0.06)" className="bp-fade" style={dly(d + 0.3)} />
          <polygon points={pts([[10, 10, z], [SX - 10, 10, z], [SX - 10, SY - 10, z], [10, SY - 10, z]])} fill="none" stroke={GREY} strokeWidth={0.8} className="bp-fade" style={dly(d + 0.4)} />
        </>
      )}
      <g fill="none" stroke={LINE} strokeLinecap="round">
        <g strokeWidth={1.6} strokeOpacity={0.8} style={dly(d + 0.2)}>
          <polygon points={top(z)} pathLength={1} className="bp-draw" />
          <polyline points={pts([[0, SY, z], [0, SY, z - T], [SX, SY, z - T], [SX, 0, z - T]])} pathLength={1} className="bp-draw" />
          <path d={`M${P(SX, SY, z)}L${P(SX, SY, z - T)}`} pathLength={1} className="bp-draw" />
        </g>
        <path d={beams} strokeWidth={0.9} strokeOpacity={0.28} className="bp-fade" style={dly(d + 0.4)} />
      </g>
      <g className="bp-fade" style={dly(d + 0.3)}>
        <text x={40} y={ly + 4} fill={MUTED} fontSize={11}>{k === 0 ? 'GL' : `L0${k}`} {ELEV[k]}</text>
        <path d={`M112 ${ly} H${lx - 6}`} stroke={GREY} strokeWidth={0.8} strokeDasharray="3 3" fill="none" />
      </g>
    </g>
  )
}

/** a plain isometric box, used for plant and equipment */
function Box({ x, y, z, w, d, h, delay = 0 }: { x: number; y: number; z: number; w: number; d: number; h: number; delay?: number }) {
  return (
    <g className="bp-fade" style={dly(delay)} stroke={LINE} strokeWidth={1.6}>
      <polygon points={pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={PAPER} />
      <polygon points={pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])} fill="#0b0b0b" />
      <polygon points={pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])} fill="url(#hd)" stroke={ACCENT} />
    </g>
  )
}

/* ---------- overlay 1 · project management ---------- */

function ProjectOverlay() {
  const done = [12, 12, 11, 8, 4, 0]
  const sum = done.reduce((a, b) => a + b, 0)
  const pct = Math.round((sum / 72) * 100)
  return (
    <>
      <polygon points={pts([[-12, -12, 0], [SX + 12, -12, 0], [SX + 12, SY + 12, 0], [-12, SY + 12, 0]])} fill="none" stroke={GREY} strokeDasharray="6 4" className="bp-fade" />
      {done.map((d, i) => {
        const fill = d === 12 ? 'url(#hd)' : d > 0 ? 'url(#hl)' : 'none'
        const [l, r] = faces(i + 1)
        return (
          <g key={i} className="bp-fade" style={dly(0.2 + i * 0.12)}>
            <polygon points={l} fill={fill} />
            <polygon points={r} fill={fill} />
          </g>
        )
      })}

      <PanelHead cx={440} cy={40} label="Riverside Tower, Progress by Level" />
      <g className="bp-fade" style={dly(0.3)}>
        <text x={428} y={98} fill="#fff" fontSize={30} fontWeight={600}>{pct}%</text>
        <text x={510} y={92} fill={MUTED} fontSize={12}>{sum} / 72 Tasks Complete</text>
        <rect x={428} y={110} width={268} height={6} fill="rgba(255,255,255,0.12)" />
        <rect x={428} y={110} width={(268 * sum) / 72} height={6} fill={ACCENT} className="bp-grow-x" />
      </g>
      {done.map((d, i) => {
        const k = i + 1
        const y = ry(k)
        return (
          <g key={k} className="bp-fade" style={dly(0.35 + i * 0.1)}>
            <path d={`M${RX + 6} ${y} H416`} stroke={ACCENT} strokeOpacity={0.5} strokeDasharray="3 3" fill="none" />
            <circle cx={RX + 4} cy={y} r={2.5} fill={ACCENT} />
            <text x={424} y={y + 4} fill="#fff" fontSize={12}>Level 0{k}</text>
            <rect x={492} y={y - 3} width={120} height={5} fill="rgba(255,255,255,0.12)" />
            <rect x={492} y={y - 3} width={(120 * d) / 12} height={5} fill={ACCENT} />
            <text x={622} y={y + 4} fill={ACCENT} fontSize={12} fontWeight={600}>{Math.round((d / 12) * 100)}%</text>
            <text x={696} y={y + 4} textAnchor="end" fill={GREY} fontSize={11}>{d}/12</text>
          </g>
        )
      })}
    </>
  )
}

/* ---------- overlay 2 · information management (bare frame) ---------- */

function InfoOverlay() {
  const [cx, cy] = pr(SX, SY, 3 * H)
  const events = [
    ['Uploaded', 'DWG-102, Rev A', 'Mon 09:12'],
    ['Commented', 'Structural Query Raised', 'Mon 14:40'],
    ['Revised', 'Rev B Issued', 'Tue 10:05'],
    ['Decision Logged', 'Approved with Changes', 'Wed 16:20'],
    ['Revised', 'Rev C Issued', 'Thu 11:30'],
  ]
  return (
    <>
      {/* the changed area: a plain rectangle */}
      <rect x={cx - 36} y={cy - 48} width={66} height={70} fill="none" stroke={ACCENT} strokeWidth={1.6} pathLength={1} className="bp-draw" style={dly(0.2)} />
      <path d={`M${cx + 30} ${cy - 14} H382 V136 H426`} fill="none" stroke={ACCENT} strokeDasharray="3 3" className="bp-fade" style={dly(0.9)} />

      {[
        { x: 428, y: 104, l: 'Rev A', d: 0.3 },
        { x: 438, y: 120, l: 'Rev B', d: 0.45 },
        { x: 448, y: 136, l: 'Rev C', d: 0.6 },
      ].map((s) => (
        <g key={s.l} style={dly(s.d)}>
          <rect x={s.x} y={s.y} width={100} height={64} fill={PAPER} stroke={LINE} strokeWidth={1.6} pathLength={1} className="bp-draw" />
          <text x={s.x + 8} y={s.y + 12} fill={s.l === 'Rev C' ? ACCENT : GREY} fontSize={11} className="bp-fade">{s.l}</text>
        </g>
      ))}
      <g className="bp-fade" style={dly(0.9)}>
        <path d="M458 166 h40 M458 176 h30 M458 186 h36" stroke={GREY} strokeWidth={1} />
        <text x={428} y={218} fill={GREY} fontSize={11}>DWG-102 · Rev C</text>
        <text x={428} y={232} fill={MUTED} fontSize={10}>3 Revisions Kept, None Overwritten</text>
      </g>

      <PanelHead cx={440} cy={256} label="Audit Trail" />
      <line x1={440} y1={280} x2={440} y2={420} stroke={LINE} strokeOpacity={0.5} pathLength={1} className="bp-draw" style={dly(0.5)} />
      {events.map((e, i) => {
        const y = 288 + i * 34
        return (
          <g key={i} className="bp-fade" style={dly(0.6 + i * 0.18)}>
            {i === 3 ? (
              <polygon points={`440,${y - 7} 447,${y} 440,${y + 7} 433,${y}`} fill={PAPER} stroke={ACCENT} strokeWidth={1.5} />
            ) : (
              <circle cx={440} cy={y} r={5.5} fill={i === 4 ? ACCENT : PAPER} stroke={ACCENT} strokeWidth={1.5} />
            )}
            <text x={458} y={y + 4} fill="#fff" fontSize={12} fontWeight={600}>{e[0]}</text>
            <text x={458} y={y + 17} fill={MUTED} fontSize={10}>{e[1]}</text>
            <text x={696} y={y + 4} textAnchor="end" fill={GREY} fontSize={11}>{e[2]}</text>
          </g>
        )
      })}
    </>
  )
}

/* ---------- overlay 3 · BIM & open BIM (the model explodes, bare frame) ---------- */

function BimOverlay() {
  const k = 5
  const [hx, y1] = pr(SX, 0, (k - 1) * H)
  const [, y2] = pr(SX, 0, k * H - T)
  const o = off(k)
  const a = y1 + o
  const b = y2 + o
  const my = (a + b) / 2
  const corners: [number, number][] = [[0, 0], [SX, 0], [SX, SY], [0, SY]]
  return (
    <>
      {/* guides that tie the separated levels together */}
      <g stroke={GREY} strokeWidth={1} strokeDasharray="2 4" className="bp-fade" style={dly(0.5)}>
        {Array.from({ length: LEVELS }, (_, i) => i + 1).flatMap((lv) =>
          corners.map(([cx, cy]) => {
            const [x, y] = pr(cx, cy, (lv - 1) * H)
            return <line key={`${lv}-${cx}-${cy}`} x1={x} y1={y + off(lv - 1)} x2={x} y2={y + off(lv)} />
          }),
        )}
      </g>
      <line x1={hx} y1={a} x2={hx} y2={b} stroke={ACCENT} strokeWidth={4} pathLength={1} className="bp-draw" style={dly(0.7)} />
      <g className="bp-fade" style={dly(0.9)}>
        <circle cx={hx} cy={my} r={9} fill="none" stroke={ACCENT} strokeWidth={0.9} />
        <path d={`M${hx + 9} ${my} H412 V160 H428`} stroke={ACCENT} strokeWidth={1.2} fill="none" />
      </g>

      <PanelHead cx={440} cy={40} label="Structured Data" />
      <g className="bp-fade" style={dly(1)}>
        <rect x={428} y={96} width={268} height={128} fill={PAPER} stroke={LINE} strokeWidth={1.2} />
        <text x={444} y={118} fill="#fff" fontSize={13} fontWeight={600}>Column C-14, Level 05</text>
        <line x1={444} y1={126} x2={680} y2={126} stroke="rgba(255,255,255,0.2)" />
        {[['GlobalId', '3f9A…c1'], ['IFC Class', 'IfcColumn'], ['Material', 'C30/37'], ['Elevation', '+14.40'], ['Fire Rating', 'R60']].map(([key, v], i) => (
          <g key={key}>
            <text x={444} y={146 + i * 16} fill={MUTED} fontSize={11}>{key}</text>
            <text x={680} y={146 + i * 16} textAnchor="end" fill="#fff" fontSize={11}>{v}</text>
          </g>
        ))}
      </g>
      <Flow d="M562 224 V268" delay={1.1} />
      <Flow d="M444 224 V246 H414 V366 H428" delay={1.1} />
      {[
        { y: 268, t: 'Project Record', s: 'Tasks, Issues, Approvals' },
        { y: 344, t: 'Asset Record', s: 'Equipment, Specs, Manuals' },
      ].map((r) => (
        <g key={r.t} className="bp-fade" style={dly(1.3)}>
          <rect x={428} y={r.y} width={268} height={44} fill="rgba(8,169,237,0.1)" stroke={ACCENT} strokeWidth={1.2} />
          <text x={562} y={r.y + 20} textAnchor="middle" fill="#fff" fontSize={13} fontWeight={600}>{r.t}</text>
          <text x={562} y={r.y + 35} textAnchor="middle" fill={MUTED} fontSize={11}>{r.s}</text>
        </g>
      ))}
    </>
  )
}

/* ---------- overlay 4 · procurement & commercial ---------- */

function CommercialOverlay() {
  const rows = [
    ['Concrete C30', '118', 'm³', 'Quoted'],
    ['Rebar B500', '9.6', 't', 'Ordered'],
    ['Formwork', '340', 'm²', 'Ordered'],
    ['Blockwork', '42.5', 'm²', 'Delivered'],
  ]
  const bars = [
    { l: 'Budget', f: 1 },
    { l: 'Committed', f: 0.72 },
    { l: 'Paid', f: 0.45 },
  ]
  const [mx, my] = pr(SX / 2, SY + 14, 3 * H)
  const [, vy1] = pr(0, SY, 4 * H)
  const [, vy2] = pr(0, SY, 3 * H)
  const [fl, fr] = faces(4)
  const statusColor = (s: string) => (s === 'Quoted' ? 'rgba(255,255,255,0.85)' : ACCENT)
  return (
    <>
      <g className="bp-fade" style={dly(0.2)}>
        <polygon points={fl} fill="url(#hd)" />
        <polygon points={fr} fill="url(#hd)" />
      </g>
      <g stroke={ACCENT} strokeWidth={3.2} strokeOpacity={0.9} strokeLinecap="round">
        {COLS.map(([x, y]) => {
          const [x1, y1] = pr(x, y, 3 * H)
          const [x2, y2] = pr(x, y, 4 * H - T)
          return <line key={`${x}-${y}`} x1={x1} y1={y1} x2={x2} y2={y2} pathLength={1} className="bp-draw" style={dly(0.4)} />
        })}
      </g>
      <g transform={`translate(${mx} ${my}) rotate(30)`}>
        <HDim x1={-81} x2={81} y={0} label="Length 18.0 m" below />
      </g>
      <VDim x={132} y1={vy1} y2={vy2} label="3.60 m" />

      <PanelHead cx={440} cy={56} label="Bill of Quantities" />
      <g className="bp-fade" style={dly(0.3)}>
        <rect x={424} y={80} width={272} height={24} fill="rgba(8,169,237,0.1)" />
        <rect x={424} y={80} width={272} height={120} fill="none" stroke={LINE} strokeOpacity={0.4} />
        {[['Item', 432, 'start'], ['Qty', 580, 'end'], ['Unit', 590, 'start'], ['Status', 688, 'end']].map(([h, x, a]) => (
          <text key={h as string} x={x as number} y={96} textAnchor={a as 'start' | 'end'} fill={GREY} fontSize={11}>{h}</text>
        ))}
        {rows.map((r, i) => {
          const y = 104 + i * 24
          return (
            <g key={r[0]}>
              <line x1={424} y1={y} x2={696} y2={y} stroke={LINE} strokeOpacity={0.25} />
              <text x={432} y={y + 16} fill="#fff" fontSize={12}>{r[0]}</text>
              <text x={580} y={y + 16} textAnchor="end" fill="#fff" fontSize={12}>{r[1]}</text>
              <text x={590} y={y + 16} fill={MUTED} fontSize={12}>{r[2]}</text>
              <text x={688} y={y + 16} textAnchor="end" fill={statusColor(r[3])} fontSize={12}>{r[3]}</text>
            </g>
          )
        })}
      </g>
      <Flow d={`M${RX + 6} ${ry(3)} H410 V116 H424`} delay={0.6} width={1.2} opacity={0.7} />
      <Flow d={`M${RX + 6} ${(ry(3) + ry(4)) / 2} H402 V140 H424`} delay={0.7} width={1.2} opacity={0.7} />

      <PanelHead cx={440} cy={232} label="Cost Position" />
      {bars.map((b, i) => {
        const c = 270 + i * 32
        return (
          <g key={b.l} className="bp-fade" style={dly(0.6 + i * 0.15)}>
            <text x={428} y={c + 4} fill="rgba(255,255,255,0.85)" fontSize={12}>{b.l}</text>
            <rect x={506} y={c - 8} width={150} height={14} fill="none" stroke={LINE} strokeOpacity={0.4} />
            <g className="bp-grow-x"><rect x={506} y={c - 8} width={150 * b.f} height={14} fill="url(#hd)" /></g>
            <line x1={506 + 150 * b.f} y1={c - 12} x2={506 + 150 * b.f} y2={c + 10} stroke={ACCENT} strokeWidth={1.5} />
            <text x={668} y={c + 4} fill={ACCENT} fontSize={12} fontWeight={600}>{Math.round(b.f * 100)}%</text>
          </g>
        )
      })}
      <HDim x1={506} x2={656} y={376} label="Total Budget" color={GREY} below />
    </>
  )
}

/* ---------- overlay 5 · asset management ---------- */

function AssetOverlay() {
  const roof = LEVELS * H
  const [ax, ay] = pr(130, 50, roof + 16)
  const [lx, ly] = pr(160, 84, roof + 10)
  const [cx, cy] = pr(203, 42, 18)
  const lift: [number, number][] = [[146, 70], [174, 70], [174, 98], [146, 98]]
  const cards = [
    { y: 90, name: 'Air Handling Unit', tag: 'AHU-01', items: ['Manual', 'Warranty', 'Work Order'] },
    { y: 160, name: 'Passenger Lift', tag: 'L-01', items: ['Manual', 'Work Order'] },
    { y: 230, name: 'Chiller', tag: 'CH-02', items: ['Manual', 'Warranty'] },
  ]
  const flags = [580, 612, 644, 676]
  return (
    <>
      {/* chiller plant sits just outside the building, at ground level */}
      <Box x={188} y={30} z={0} w={30} d={24} h={18} delay={0.3} />
      <Box x={100} y={30} z={roof} w={60} d={40} h={16} delay={0.5} />
      <g stroke={ACCENT} strokeWidth={1.2} strokeDasharray="4 3" fill="none" className="bp-fade" style={dly(0.7)}>
        {lift.map(([x, y]) => {
          const [x1, y1] = pr(x, y, 0)
          const [x2, y2] = pr(x, y, roof + 10)
          return <line key={`${x}-${y}`} x1={x1} y1={y1} x2={x2} y2={y2} />
        })}
        <polygon points={pts(lift.map(([x, y]) => [x, y, roof + 10] as [number, number, number]))} />
      </g>

      <Flow d={`M${ax} ${ay} H408 V119 H428`} delay={0.8} width={1.2} opacity={0.7} />
      <Flow d={`M${lx} ${ly} H400 V189 H428`} delay={0.9} width={1.2} opacity={0.7} />
      <Flow d={`M${cx} ${cy} H412 V259 H428`} delay={1} width={1.2} opacity={0.7} />

      <PanelHead cx={440} cy={56} label="Equipment, Linked to the Record" />
      {cards.map((c, i) => (
        <g key={c.tag}>
          <g className="bp-fade" style={dly(0.8 + i * 0.15)}>
            <rect x={428} y={c.y + 10} width={268} height={58} fill={PAPER} stroke={LINE} strokeWidth={1.2} />
            <text x={444} y={c.y + 32} fill="#fff" fontSize={13} fontWeight={600}>{c.name}</text>
            <text x={680} y={c.y + 32} textAnchor="end" fill={ACCENT} fontSize={11}>{c.tag}</text>
          </g>
          <Chips cx={444} y={c.y + 40} items={c.items} delay={1.1 + i * 0.15} left />
        </g>
      ))}

      <PanelHead cx={440} cy={326} label="Life Cycle" />
      <g className="bp-grow-x" style={dly(0.8)}><rect x={428} y={364} width={100} height={22} fill="url(#hg)" /></g>
      <g className="bp-grow-x" style={dly(1)}><rect x={528} y={364} width={168} height={22} fill="url(#hd)" /></g>
      <rect x={428} y={364} width={100} height={22} fill="none" stroke={GREY} pathLength={1} className="bp-draw" style={dly(0.8)} />
      <rect x={528} y={364} width={168} height={22} fill="none" stroke={ACCENT} pathLength={1} className="bp-draw" style={dly(1)} />
      <g className="bp-fade" style={dly(1.3)}>
        <line x1={528} y1={340} x2={528} y2={394} stroke={ACCENT} strokeDasharray="4 3" />
        <text x={534} y={344} fill={ACCENT} fontSize={11}>Handover</text>
        {flags.map((x) => (
          <g key={x}>
            <line x1={x} y1={364} x2={x} y2={350} stroke={ACCENT} />
            <polygon points={`${x},350 ${x + 9},354 ${x},358`} fill={ACCENT} />
          </g>
        ))}
        <text x={428} y={408} fill={MUTED} fontSize={11}>Design and Build</text>
        <text x={534} y={408} fill={ACCENT} fontSize={11}>Operation and Maintenance</text>
      </g>
    </>
  )
}

function Building({ mode }: { mode: number }) {
  const overlays = [ProjectOverlay, InfoOverlay, BimOverlay, CommercialOverlay, AssetOverlay]
  const Overlay = overlays[mode]
  // the information and BIM sheets show the bare frame: facade fades out
  const skeleton = mode === 1 || mode === 2
  return (
    <>
      <g className={skeleton ? 'bp-skeleton' : undefined}>
        {Array.from({ length: LEVELS + 1 }, (_, k) => (
          <Level key={k} k={k} explode={mode === 2} />
        ))}
      </g>
      {/* key={mode} remounts only this layer, so its drawing animation replays on every switch */}
      <g key={mode}>
        <Overlay />
      </g>
    </>
  )
}

/* ================================================================== */
/* 4. SHEET FRAME + STYLES                                             */
/* ================================================================== */

function Sheet({ mode }: { mode: number }) {
  return (
    <svg viewBox="0 0 720 470" role="img" aria-label={`${sheetNames[mode]}: one building model`} className="bp-svg block h-auto w-full">
      <Defs />
      <rect width={720} height={470} fill={PAPER} />
      <rect width={720} height={470} fill="url(#grid)" />
      <rect x={6} y={6} width={708} height={458} fill="none" stroke="rgba(255,255,255,0.25)" />
      <rect x={14} y={14} width={692} height={442} fill="none" stroke={DIV} />
      <PanelHead cx={40} cy={40} label="One Building Model" />
      <Building mode={mode} />
    </svg>
  )
}

const sheetCss = `
  /* ---- layout: heading, sheet, menu on phones/tablets; menu left + sheet right on desktop ---- */
  .bp-wrap { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-areas: "head" "sheet" "list"; gap: 32px; }
  .bp-head { grid-area: head; }
  .bp-sheet { grid-area: sheet; width: 100%; min-width: 0; overflow: hidden; }
  .bp-svg { display: block; width: 100%; height: auto; }
  .bp-list { grid-area: list; }
  @media (min-width: 1024px) {
    .bp-wrap { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-areas: "head sheet" "list sheet"; grid-template-rows: auto 1fr; column-gap: 64px; row-gap: 0; align-items: start; }
    .bp-sheet { align-self: center; margin-top: 200px }
    .bp-list { margin-top: 32px; }
  }
  @media (min-width: 1280px) { .bp-wrap { column-gap: 80px; } }

  /* ---- sheet animations ---- */
  .bp-draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: bp-draw .9s ease-out forwards; animation-delay: var(--d, 0s); }
  .bp-grow-x { transform-box: fill-box; transform-origin: left center; transform: scaleX(0); animation: bp-sx .8s ease-out forwards; animation-delay: calc(var(--d, 0s) + .45s); }
  .bp-fade { opacity: 0; animation: bp-fade .5s ease-out forwards; animation-delay: calc(var(--d, 0s) + .3s); }
  .bp-lvl { transition: transform .9s cubic-bezier(.2,.8,.2,1); }
  .bp-facade { transition: opacity .6s ease; }
  .bp-skeleton .bp-facade { opacity: 0; }
  @keyframes bp-draw { to { stroke-dashoffset: 0 } }
  @keyframes bp-sx { to { transform: scaleX(1) } }
  @keyframes bp-fade { to { opacity: 1 } }

  /* ---- menu line: fills over INTERVAL while auto-playing, shows full while the row is held ---- */
  .bp-line { position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: #08a9ed; transform: scaleX(0); transform-origin: left center; pointer-events: none; }
  .bp-line-run { animation: bp-fill var(--bp-dur, 4s) linear forwards; }
  .bp-line-held { transform: scaleX(1); }
  @keyframes bp-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }

  @media (prefers-reduced-motion: reduce) {
    .bp-draw { stroke-dashoffset: 0; animation: none }
    .bp-grow-x { transform: none; animation: none }
    .bp-fade { opacity: 1; animation: none }
    .bp-lvl, .bp-facade { transition: none }
    .bp-line-run { animation: none; transform: scaleX(1) }
  }
`

/* ================================================================== */
/* 5. LEFT LIST ROW                                                    */
/* ================================================================== */

type RowProps = {
  feature: { title: string; text: string }
  isLast: boolean
  active: boolean
  held: boolean
  running: boolean
  onHold: () => void
  onRelease: () => void
  onTouch: () => void
}

function FeatureRow({ feature, isLast, active, held, running, onHold, onRelease, onTouch }: RowProps) {
  const lineStyle = {
    '--bp-dur': `${INTERVAL}ms`,
    animationPlayState: running ? 'running' : 'paused',
  } as CSSProperties

  return (
    <article
      tabIndex={0}
      onMouseEnter={onHold}
      onMouseLeave={onRelease}
      onFocus={onHold}
      onBlur={onRelease}
      onClick={onHold}
      onTouchStart={onTouch}
      className={`relative max-w-[640px] cursor-pointer py-5 outline-none focus-visible:ring-2 focus-visible:ring-[#08a9ed] sm:py-6 lg:max-w-[500px] ${
        !isLast ? 'border-b border-white/25' : ''
      }`}
    >
      <p className={`text-[17px] leading-[26px] transition-transform duration-500 ease-out sm:text-lg sm:leading-7 ${active ? 'translate-x-2.5' : ''}`}>
        <strong className="font-semibold capitalize text-[#08a9ed]">{feature.title} - </strong>
        <span className="text-white/90">{feature.text}</span>
      </p>

      {/* the line at the end of the row: a timer while auto-playing, full while held */}
      <i
        aria-hidden="true"
        key={held ? 'held' : 'run'}
        className={`bp-line ${active ? (held ? 'bp-line-held' : 'bp-line-run') : ''}`}
        style={lineStyle}
      />
    </article>
  )
}

/* ================================================================== */
/* 6. SECTION                                                          */
/* ================================================================== */

export default function Platform() {
  const [active, setActive] = useState(0)
  const [held, setHeld] = useState(false) // a row is hovered / focused / tapped
  const [visible, setVisible] = useState(true) // section is on screen
  const sectionRef = useRef<HTMLElement>(null)
  const touchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // auto-play: moves to the next menu every INTERVAL, stops while a row is held or the section is off screen
  useEffect(() => {
    if (held || !visible) return
    const t = setTimeout(() => setActive((a) => (a + 1) % platformFeatures.length), INTERVAL)
    return () => clearTimeout(t)
  }, [active, held, visible])

  // only cycle while the section can be seen
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => () => clearTimeout(touchTimer.current), [])

  const hold = (i: number) => {
    setActive(i)
    setHeld(true)
  }
  const release = () => setHeld(false)
  // touch screens have no hover: a tap holds the row, then auto-play comes back
  const touch = (i: number) => {
    hold(i)
    clearTimeout(touchTimer.current)
    touchTimer.current = setTimeout(() => setHeld(false), TOUCH_RESUME)
  }

  return (
    <section ref={sectionRef} id="platform" className="bg-black px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <style>{sheetCss}</style>

      <div className="bp-wrap mx-auto w-full max-w-[1600px]">
        <div className="bp-head">
          <p className="mb-5 text-sm uppercase tracking-wide text-[#08b5f5] sm:mb-8 sm:text-base">The platform</p>
          <h2 className="landing-card-heading max-w-[700px] leading-[1.08] tracking-tight">
            One Login. One<br className="hidden sm:block" /> Connected <span className="text-[#08a9ed]">Record</span>.
          </h2>
        </div>
        <div className="bp-sheet" aria-live="polite">
          <Sheet mode={active} />
        </div>

        <div className="bp-list">
          {platformFeatures.map((feature, index) => (
            <FeatureRow
              key={feature.title}
              feature={feature}
              isLast={index === platformFeatures.length - 1}
              active={active === index}
              held={held}
              running={visible}
              onHold={() => hold(index)}
              onRelease={release}
              onTouch={() => touch(index)}
            />
          ))}
        </div>
      </div>
    </section>
  )
}