'use client'

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'

const traditionalWorkflow = [
  'Project and asset information kept apart',
  'Handover as a file transfer',
  'Information recreated after completion',
  'Many tools and disconnected records',
]

const yatzarWorkflow = [
  'One connected project and asset record',
  'Handover as a lifecycle transition',
  'Information carried forward into operation',
  'openBIM oriented information workflows',
]

const STEP_MS = 2000 // each difference stays highlighted for 2 seconds
const TOUCH_HOLD_MS = 6000 // after a tap on touch screens, wait before autoplay resumes

export default function WhyYatzar() {
  return (
    <section id="why-yatzar" className="bg-[#171717] px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="mb-8 text-base uppercase tracking-wide text-[#08b5f5]">Why Yatzar Manage</p>
        <h2 className="landing-card-heading max-w-[720px] leading-[1.08] tracking-tight">
          More Than <span className="text-[#08a9ed]">Project<br className="hidden sm:block" /> Management</span>.
        </h2>
        <p className="mt-8 max-w-[800px] text-base leading-[1.65] text-white/85 sm:text-lg">
          Most workflows treat handover as the finish line. Yatzar Manage treats it as the move from project information to asset information.
        </p>

        <div className="mt-16">
          <WorkflowCompare />
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Comparison: autoplay (2s) only while in view, paused while hovered  */
/* ------------------------------------------------------------------ */

function WorkflowCompare() {
  const [active, setActive] = useState(0)
  const [inView, setInView] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [held, setHeld] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastPointer = useRef('mouse')

  // Respect reduced-motion: no autoplay (hover / tap still work)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduceMotion(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Track whether this block is on screen
  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        const rootH = entry.rootBounds?.height ?? window.innerHeight
        const visible = entry.intersectionRatio >= 0.35 || entry.intersectionRect.height >= rootH * 0.5
        setInView(visible)
        if (!visible) setHovered(false)
      },
      { threshold: Array.from({ length: 11 }, (_, i) => i / 10) }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => () => clearTimeout(holdTimer.current), [])

  // Autoplay runs only when visible, not hovered, and not briefly held after a tap
  const playing = inView && !hovered && !held && !reduceMotion
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setActive((i) => (i + 1) % 4), STEP_MS)
    return () => clearInterval(id)
  }, [playing])

  const groupIndex = (target: EventTarget | null) => {
    const g = (target as Element | null)?.closest?.('[data-g]')
    return g ? Number(g.getAttribute('data-g')) : -1
  }

  const onSvgOver = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType !== 'mouse') return
    const i = groupIndex(e.target)
    if (i >= 0) setActive(i)
  }

  const onSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    const i = groupIndex(e.target)
    if (i < 0) return
    setActive(i)
    if (lastPointer.current !== 'mouse') {
      setHeld(true)
      clearTimeout(holdTimer.current)
      holdTimer.current = setTimeout(() => setHeld(false), TOUCH_HOLD_MS)
    }
  }

  const columns = [
    { key: 'trad', title: 'Traditional workflow', html: SCENES[0], items: traditionalWorkflow, cls: 'wy-L', traditional: true },
    { key: 'yatzar', title: 'Yatzar Manage', html: SCENES[1], items: yatzarWorkflow, cls: 'wy-R', traditional: false },
  ]

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label="Traditional workflow compared with Yatzar Manage"
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)]"
      onPointerDown={(e) => {
        lastPointer.current = e.pointerType
      }}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHovered(false)
      }}
    >
      <style>{css}</style>

      {columns.map((col, idx) => (
        <div key={col.key} className="contents">
          {idx === 1 && <span aria-hidden="true" className="my-8 h-px bg-[#525252] lg:my-0 lg:h-auto lg:w-px" />}

          <div className={`min-w-0 ${idx === 0 ? 'lg:pr-8 xl:pr-12' : 'lg:pl-8 xl:pl-12'}`}>
            <h3 className="mb-6 text-3xl font-semibold leading-tight lg:text-[32px] xl:text-[39px]">{col.title}</h3>

            <svg
              viewBox="0 0 640 540"
              role="img"
              aria-label={col.title}
              data-a={active}
              className={`wy-svg ${col.cls} block h-auto w-full`}
              onPointerOver={onSvgOver}
              onClick={onSvgClick}
              dangerouslySetInnerHTML={{ __html: col.html }}
            />

            <div className="min-h-[76px] pt-5 sm:min-h-[88px]">
              <p
                key={active}
                className={`wy-cap flex items-start gap-3 text-base leading-snug sm:text-xl ${
                  col.traditional ? 'text-white/60' : 'font-medium text-white'
                }`}
              >
                <span aria-hidden="true" className="mt-px flex h-6 w-6 shrink-0 items-center justify-center sm:mt-0.5">
                  {col.traditional ? (
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                      <path d="m6 6 12 12M18 6 6 18" stroke="#8b93a1" strokeWidth="1.7" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
                      <path d="m4 12 5 5L20 6" stroke="#00A6F4" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span>{col.items[active]}</span>
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scoped styles                                                       */
/* ------------------------------------------------------------------ */

const ACC = '#08b5f5'

const css = `
.wy-L{--s:#5b667a;--a:#8b93a1}
.wy-R{--s:#6e8fa8;--a:${ACC}}
.wy-svg .d{opacity:.3;transition:opacity .4s ease}
.wy-svg[data-a="0"] .d0,.wy-svg[data-a="1"] .d1,.wy-svg[data-a="2"] .d2,.wy-svg[data-a="3"] .d3{opacity:1}
.wy-svg .hit{fill:rgba(0,0,0,.001)}
.wy-svg .rb{fill:#0b0b0d;stroke:#2a2d34;stroke-width:1.2}
.wy-svg .fz{fill:#0b0b0d}
.wy-svg .eq{fill:#0e0e10;stroke:#7d8796;stroke-width:1.3}
.wy-svg .ln{fill:none;stroke:var(--s);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.wy-svg .ds{stroke-dasharray:4 5}
.wy-svg .ac{stroke:var(--a)}
.wy-svg .ic{fill:none;stroke:var(--a);stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round}
.wy-svg .lb{font-family:inherit;font-weight:500;font-size:11.5px;fill:#c9d3de;text-anchor:middle}
.wy-svg .pt{font-family:inherit;font-weight:600;font-size:8.5px;fill:#1b2530;text-anchor:middle}
.wy-svg .trl{animation:wy-trl 2.6s ease-in-out infinite alternate}
@keyframes wy-trl{to{transform:translateX(34px)}}
.wy-cap{animation:wy-fade .3s ease both}
@keyframes wy-fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){
  .wy-svg .d{transition:none}
  .wy-svg .trl,.wy-cap{animation:none}
}
`

/* ------------------------------------------------------------------ */
/* Scene drawing (SVG strings). false = traditional, true = Yatzar     */
/* ------------------------------------------------------------------ */

const ED = '#7d8796'
const MT = '#0e0e10'
const INK = '#8a8f98'

const IC: Record<string, string> = {
  cad: '<path d="M0 -6l6 3v6l-6 3l-6 -3v-6zM-6 -3l6 3l6 -3M0 0v6"/>',
  sheet: '<rect x="-6" y="-6" width="12" height="12" rx="1.5"/><path d="M-6 0h12M0 -6v12"/>',
  pdf: '<path d="M-5 -6h7l3 3v9h-10zM2 -6v3h3"/>',
  db: '<ellipse cx="0" cy="-4" rx="6" ry="2.5"/><path d="M-6 -4v8c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-8M-6 0c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5"/>',
}

const tx = (x: number, y: number, s: string) => `<text class="lb" x="${x}" y="${y}">${s}</text>`
const mt = (x: number, y: number, w: number, h: number, rx = 2) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${MT}" stroke="${ED}" stroke-width="1"/>`
const dk = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#1b1b1f"/>`
const tack = (x: number, y: number, r: boolean) => `<circle cx="${x}" cy="${y}" r="3" fill="${r ? ACC : '#cfd6de'}"/>`
const pap = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e9edf2"/>`

const plate = (x: number, y: number, w: number, t: string, r: boolean) =>
  r
    ? `<rect x="${x}" y="${y}" width="${w}" height="11" rx="1.5" fill="#cfd6dc" stroke="#8a94a0" stroke-width=".8"/><text class="pt" x="${x + w / 2}" y="${y + 8.2}">${t}</text>`
    : `<g transform="rotate(-5 ${x + w / 2} ${y + 6})"><rect x="${x + w / 2 - 10}" y="${y - 4}" width="20" height="20" fill="#e9edf2"/><text class="pt" style="font-size:12px" x="${x + w / 2}" y="${y + 11}">?</text></g>`

/* 1: pin board */
const r1 = (r: boolean) => {
  const g = (a: number, cx: number, cy: number, c: string) => `<g transform="rotate(${a} ${cx} ${cy})">${c}</g>`
  const rot = r ? [0, 0, 0] : [-3, 2.5, -2]
  let s = mt(112, 128, 226, 154, 3) + `<rect x="119" y="135" width="212" height="140" fill="${MT}"/>`
  const dr =
    pap(130, 146, 80, 58) +
    `<path d="M138 154h52v26h-52zM164 154v26M138 167h26M176 180v6" fill="none" stroke="${INK}"/><rect x="186" y="186" width="20" height="12" fill="none" stroke="${INK}"/><path d="M189 190h14M189 194h10" stroke="${INK}"/>`
  const rg =
    pap(220, 142, 52, 70) +
    `<rect x="224" y="146" width="44" height="8" fill="#4a5360"/><path d="M224 162h44M224 170h44M224 178h44M224 186h44M224 194h44M224 202h44M246 156v52" stroke="${INK}" stroke-width=".9"/>`
  const mn = `<rect x="282" y="150" width="40" height="56" fill="${r ? ACC : '#6b7480'}"/><rect x="282" y="150" width="6" height="56" fill="#000" opacity=".25"/><path d="M294 166h22M294 174h16" stroke="#e9edf2" stroke-width="2"/><rect x="294" y="188" width="22" height="8" fill="#e9edf2" opacity=".85"/>`
  s += g(rot[0], 170, 175, dr) + g(rot[1], 246, 177, rg) + g(rot[2], 302, 178, mn)
  if (r) {
    const pts: [number, number][] = [[170, 150], [246, 146], [302, 154], [240, 227]]
    s +=
      pap(210, 222, 60, 50) +
      `<path d="M240 232l16 8v12l-16 8l-16 -8v-12zM224 240l16 8l16 -8M240 248v12" fill="none" stroke="${ACC}" stroke-width="1.2"/><g fill="none" stroke="${ACC}" stroke-width="1.3"><path d="M170 150Q196 214 240 227"/><path d="M246 146Q236 190 240 227"/><path d="M302 154Q290 206 240 227"/></g>` +
      pts.map(([x, y]) => tack(x, y, true)).join('')
  } else {
    const pts: [number, number][] = [[170, 150], [246, 146], [302, 154], [228, 233]]
    s +=
      `<g transform="rotate(-5 153 238)"><rect x="140" y="226" width="26" height="26" fill="#e9edf2"/><path d="M145 234h14M145 240h10" stroke="#8b93a1"/></g>` +
      `<g transform="rotate(4 302 246)"><rect x="290" y="234" width="24" height="24" fill="#aab2bd"/><path d="M295 242h12M295 248h8" stroke="#5b667a"/></g>` +
      `<g transform="rotate(-2 228 248)">${pap(200, 228, 56, 40)}<path d="M208 240h40M208 248h30M208 256h36" stroke="${INK}"/></g>` +
      pts.map(([x, y]) => tack(x, y, false)).join('')
  }
  return s
}

/* 2: handover conveyor */
const BX = (r: boolean) =>
  `<rect x="-15" y="-12" width="30" height="24" rx="1.5" fill="#d9dee5" stroke="#6b7480"/><rect x="-15" y="-12" width="30" height="7" fill="#f1f4f7" stroke="#6b7480"/><rect x="-6" y="-2" width="12" height="4" rx="2" fill="#6b7480"/>${
    r ? `<rect x="5" y="4" width="8" height="5" fill="${ACC}"/>` : ''
  }`
const bxat = (x: number, y: number, r: boolean) => `<g transform="translate(${x},${y})">${BX(r)}</g>`

const r2 = (r: boolean) => {
  const y = 466
  const seg = (a: number, b: number) => {
    let t = mt(a, y, b - a, 18, 2)
    for (let x = a + 6; x < b - 8; x += 12) t += `<rect x="${x}" y="${y - 5}" width="8" height="5" fill="${ED}"/>`
    for (let x = a + 12; x < b - 6; x += 96)
      t += `<rect x="${x}" y="${y + 18}" width="6" height="18" fill="#222a35" stroke="${ED}" stroke-width=".8"/>`
    return t
  }
  let s = r ? seg(70, 570) : seg(70, 402) + seg(460, 570)
  s += (
    [
      ['PIM', 240],
      ['AIM', 500],
    ] as [string, number][]
  )
    .map(
      ([n, x]) =>
        `<rect x="${x - 30}" y="${y + 3}" width="60" height="12" rx="1.5" fill="#cfd6dc" stroke="#8a94a0" stroke-width=".8"/><text class="pt" x="${x}" y="${y + 12}">${n}</text>`
    )
    .join('')
  if (r) {
    s +=
      mt(343, 416, 52, 6, 1) +
      mt(343, 420, 5, 46, 1) +
      mt(390, 420, 5, 46, 1) +
      `<circle cx="369" cy="419" r="2" fill="${ACC}"/>` +
      [0, -4]
        .map(
          (b) =>
            `<g><animateMotion dur="8s" begin="${b}s" repeatCount="indefinite" path="M100 449H540"/>${BX(true)}</g>`
        )
        .join('')
  } else {
    s +=
      bxat(383, 449, false) +
      bxat(350, 449, false) +
      `<g class="trl"><rect x="412" y="494" width="46" height="5" fill="#222a35" stroke="${ED}" stroke-width=".8"/><circle cx="418" cy="500" r="3" fill="#222a35"/><circle cx="452" cy="500" r="3" fill="#222a35"/><path d="M412 496L402 450" stroke="${ED}" stroke-width="2" fill="none"/><rect x="396" y="446" width="12" height="4" fill="${ED}"/>${bxat(436, 482, false)}</g>`
  }
  return s
}

/* 3: plant equipment with tag plates */
const r3 = (r: boolean) => {
  let s =
    dk(76, 436, 84, 5) +
    mt(98, 350, 30, 16, 1) +
    dk(95, 364, 36, 4) +
    mt(80, 366, 76, 70, 3) +
    `<path d="M106 366V436M132 366V436" stroke="${ED}"/><path d="M88 376h12M88 383h12M88 390h12M88 397h12M88 404h12" stroke="${ED}"/><rect x="110" y="396" width="2" height="10" fill="#aeb7c2"/><rect x="136" y="396" width="2" height="10" fill="#aeb7c2"/>` +
    plate(92, 418, 52, 'AHU-01', r)
  s +=
    dk(176, 436, 94, 5) +
    mt(160, 410, 28, 8, 1) +
    dk(158, 406, 4, 16) +
    mt(201, 378, 8, 22, 1) +
    dk(198, 376, 14, 4) +
    `<circle cx="205" cy="414" r="19" fill="${MT}" stroke="${ED}"/><circle cx="205" cy="414" r="8" fill="#222a35" stroke="${ED}"/>` +
    mt(228, 398, 40, 34, 3) +
    dk(222, 404, 8, 22) +
    `<path d="M236 400v30M242 400v30M248 400v30M254 400v30M260 400v30" stroke="${ED}" stroke-width=".8"/><circle cx="218" cy="386" r="5" fill="#cfd6dc" stroke="#8a94a0"/><path d="M218 386l2 -3" stroke="#222a35"/>` +
    plate(231, 420, 34, 'P-204', r)
  s += dk(264, 352, 6, 84) + dk(330, 352, 6, 84) + mt(270, 356, 60, 76, 1)
  for (let i = 0; i < 5; i++)
    s += `<path d="M276 ${368 + i * 13}l48 -7" stroke="#8d97a5" stroke-width="3" stroke-linecap="round"/>`
  s += mt(322, 342, 16, 12, 1) + `<path d="M330 354v6" stroke="${ED}"/>` + plate(274, 438, 52, 'FD-12', r)
  return s
}

/* 4: workstations and server rack */
const MX = [388, 440, 492, 544]
const ICONS = ['cad', 'sheet', 'pdf', 'db']
const r4 = (r: boolean) => {
  let s = dk(366, 258, 5, 178) + dk(562, 258, 5, 178) + mt(364, 252, 206, 6, 1)
  if (r) {
    s +=
      dk(368, 280, 190, 4) +
      `<g fill="none" stroke="${ACC}" stroke-width="1.3">` +
      MX.map((x, i) => `<path d="M${x} 253V${268 + i * 3}H544V300"/>`).join('') +
      `</g>` +
      mt(520, 300, 48, 136, 2) +
      `<rect x="524" y="290" width="40" height="10" rx="1.5" fill="#cfd6dc" stroke="#8a94a0" stroke-width=".8"/><text class="pt" x="544" y="298">openBIM</text>` +
      [0, 1, 2, 3, 4, 5, 6]
        .map(
          (k) =>
            `<rect x="526" y="${306 + k * 18}" width="36" height="14" fill="#10151b" stroke="${ED}" stroke-width=".8"/><circle cx="556" cy="${313 + k * 18}" r="1.4" fill="${ACC}"/><path d="M530 ${313 + k * 18}h18" stroke="${ED}" stroke-width=".8"/>`
        )
        .join('')
  }
  MX.forEach((x, i) => {
    s +=
      dk(x - 3, 240, 6, 12) +
      dk(x - 9, 250, 18, 3) +
      `<rect x="${x - 22}" y="206" width="44" height="34" rx="3" fill="#10151b" stroke="${ED}" stroke-width="1.4"/><rect x="${x - 19}" y="209" width="38" height="28" fill="#0b0b0d"/><g class="ic" transform="translate(${x},223) scale(1.5)">${IC[ICONS[i]]}</g>`
    if (!r)
      s +=
        `<path class="ln" style="stroke-width:1.2" d="M${x} 253V398"/>` +
        mt(x - 9, 398, 18, 38, 2) +
        `<rect x="${x - 6}" y="404" width="12" height="3" fill="#10151b"/><circle cx="${x + 4}" cy="428" r="1.6" fill="${ED}"/>`
  })
  return s
}

/* architectural section shell */
const pc = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${MT}" stroke="${ED}" stroke-width="1.2"/>`

/* roof: two plant units with fans / louvers */
const roofEquipment = () =>
  // left unit: two exhaust fans with blades
  `<rect class="eq" x="130" y="52" width="80" height="32" rx="2"/>` +
  `<circle class="ln" cx="152" cy="68" r="9"/><circle class="ln" cx="188" cy="68" r="9"/>` +
  `<path class="ln" style="stroke-width:1" d="M152 60v16M144 68h16M188 60v16M180 68h16"/>` +
  // right unit: louvered air handler
  `<rect class="eq" x="430" y="40" width="70" height="44" rx="2"/>` +
  `<path class="ln" style="stroke-width:.9;opacity:.7" d="M438 50h54M438 58h54M438 66h54M438 74h54"/>`

/* roof: telecom / antenna mast (the tall thin pole with the crossbar) */
const roofMast = () =>
  // guy wires holding the mast to the roof
  `<path class="ln ds" style="stroke-width:.8;opacity:.5" d="M520 32L504 84M520 32L536 84"/>` +
  // base plate
  `<rect x="512" y="80" width="16" height="4" fill="${MT}" stroke="${ED}" stroke-width="1"/>` +
  // mast pole
  `<path class="ln" style="stroke-width:2" d="M520 80V22"/>` +
  // cross arms
  `<path class="ln" style="stroke-width:1.4" d="M511 34h18M514 46h12"/>` +
  // two panel antennas
  `<rect x="507" y="26" width="5" height="16" rx="1" fill="${MT}" stroke="${ED}" stroke-width="1"/>` +
  `<rect x="528" y="26" width="5" height="16" rx="1" fill="${MT}" stroke="${ED}" stroke-width="1"/>` +
  // small dish with feed
  `<path d="M522 54q11 9 0 18z" fill="${MT}" stroke="${ED}" stroke-width="1"/><path class="ln" style="stroke-width:1" d="M522 63h9"/>` +
  // beacon light on top (accent colour on the Yatzar side)
  `<circle cx="520" cy="19" r="2.6" style="fill:var(--a)"/>`

const shell = () => {
  let g = ''
  let fp = ''
  for (let x = 24; x < 620; x += 12) g += `M${x} 526l8 -8`
  for (let x = 90; x <= 550; x += 46) fp += `M${x} 422L${x + (x - 320) * 0.16} 502`
  const lv = (y: number, t: string) =>
    `<path class="ln" style="stroke-width:1" d="M12 ${y}H50M31 ${y}l-5 -8h10z"/>` + tx(31, y - 12, t)
  return (
    `<rect class="rb" x="66" y="104" width="508" height="318"/><rect class="fz" x="66" y="104" width="508" height="14"/><rect class="fz" x="66" y="422" width="508" height="80"/><path class="ln" style="stroke-width:1;opacity:.5" d="M66 422H574${fp}"/>` +
    `<rect x="88" y="118" width="8" height="304" fill="${MT}" stroke="#5b667a" stroke-width=".8"/><rect x="342" y="118" width="8" height="304" fill="${MT}" stroke="#5b667a" stroke-width=".8"/>` +
    pc(50, 84, 540, 20) +
    pc(50, 68, 14, 16) +
    pc(576, 68, 14, 16) +
    pc(50, 104, 16, 414) +
    pc(574, 104, 16, 414) +
    pc(50, 502, 540, 16) +
    roofEquipment() +
    roofMast() +
    `<path class="ln" style="stroke-width:2" d="M20 518H620"/><path class="ln" style="stroke-width:1;opacity:.6" d="${g}"/>` +
    lv(502, '+0.00') +
    lv(104, '+3.80')
  )
}

const buildScene = (r: boolean) =>
  shell() +
  `<g class="d d0" data-g="0"><rect class="hit" x="108" y="124" width="234" height="162"/>${r1(r)}</g>` +
  `<g class="d d1" data-g="1"><rect class="hit" x="66" y="440" width="510" height="66"/>${r2(r)}</g>` +
  `<g class="d d2" data-g="2"><rect class="hit" x="72" y="320" width="270" height="120"/>${r3(r)}</g>` +
  `<g class="d d3" data-g="3"><rect class="hit" x="360" y="196" width="214" height="246"/>${r4(r)}</g>`

const SCENES = [buildScene(false), buildScene(true)]