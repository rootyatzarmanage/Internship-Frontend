import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react'

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

type StageRow = [title: string, tagline: string, records: string[], summary: string]

const S: StageRow[] = [
  ['Define', 'Capture the requirement', ['Requirements', 'Programme', 'Team & appointments'], 'People agree what the asset must do.'],
  ['Design', 'Model the intent', ['Models', 'Coordination', 'Cost plan', 'Compliance'], 'Designers model, coordinate and check.'],
  ['Execute', 'Construct as specified', ['Procurement', 'Financials', 'Progress & records'], 'The building goes up and the record grows.'],
  ['Handover', 'Transfer the digital twin', ['Asset data', 'Handover pack', 'Publish to AIM'], 'A finished floor and a finished record.'],
  ['Operate', 'Use the asset', ['Asset register', 'Live monitoring', 'Service requests'], 'People move in and the asset reports back.'],
  ['Maintain', 'Preserve asset integrity', ['Maintenance plans', 'Work orders', 'Warranties'], 'Plant is kept healthy and on warranty.'],
  ['Optimise', 'Improve through insight', ['Insights', 'Energy & carbon', 'Space'], 'Data turns into better decisions.'],
  ['Renew', 'Recover & reintegrate', ['Condition', 'Lifecycle plan', 'Refurbish'], 'The asset is refreshed and the loop restarts.'],
]

const GAP = 2200 // time on each stage, in ms
const FH = 122
/* same breakpoint as the Platform section (Tailwind `lg`) */
const LAYOUT_BREAKPOINT = 1024
const phase = (f: number) => (f < 4 ? 'pim' : 'aim')

/* ------------------------------------------------------------------ */
/* SVG string helpers (the drawing is generated once, at module load)  */
/* ------------------------------------------------------------------ */

type N = number
const r = (x: N, y: N, w: N, h: N, k = '', st = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${k}" style="${st}"/>`
const l = (a: N, b: N, c: N, d: N, k = '') => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="${k}"/>`
const ci = (x: N, y: N, q: N, k = '') => `<circle cx="${x}" cy="${y}" r="${q}" class="${k}"/>`
const pa = (d: string, k = '') => `<path d="${d}" class="${k}"/>`
const YB = (f: N) => 548 - f * FH
const pap = (x: N, y: N, w: N, h: N, n = 3) =>
  r(x, y, w, h, 'm') + Array.from({ length: n }, (_, k) => l(x + 3, y + 5 + k * 4, x + w - 3, y + 5 + k * 4, 'th')).join('')
const pin = (x: N, y: N) => ci(x, y, 1.4, 'm bl')
const G = (dx: N, q: string) => `<g transform="translate(${dx} 0)">${q}</g>`
const cube = (x: N, y: N, w: N, h: N, d = 8, k = 'm') =>
  r(x, y, w, h, k) +
  pa(`M${x + w} ${y}L${x + w + d} ${y - d}L${x + w + d} ${y + h - d}L${x + w} ${y + h}z`, 'm') +
  pa(`M${x} ${y}L${x + d} ${y - d}L${x + w + d} ${y - d}L${x + w} ${y}z`, 'm')

/* the eight floor contents: local coords, floor line y=0, ceiling y=-108 */
const CT: Array<() => string> = [
  /* Define */
  () =>
    G(-84, r(146, -86, 84, 48, 'm hv') + pap(154, -80, 22, 28, 4) + pap(182, -78, 22, 26, 3) + pap(204, -60, 20, 16, 2) + pin(165, -78) + pin(193, -76) + pin(214, -58)) +
    G(118, r(276, -80, 46, 34, 'm hv') + ([[282, -74], [296, -74], [310, -74], [282, -60], [310, -60]] as [N, N][]).map(([x, y], i) => r(x, y, 10, 10, i === 1 ? 'm bl' : 'm') + pin(x + 5, y + 1.5)).join('') + r(296, -60, 10, 10, 'bl ds')) +
    G(-125, ci(352, -84, 11, 'm hv') + l(352, -93, 352, -95) + l(352, -73, 352, -75) + l(341, -84, 343, -84) + l(361, -84, 363, -84) + l(352, -84, 352, -91) + l(352, -84, 357, -82)) +
    G(-30, pa('M152 -20L149 -34', 'hv') + r(150, -20, 24, 3, 'm') + l(154, -17, 154, 0) + l(170, -17, 170, 0)) +
    G(-30, pa('M358 -20L361 -34', 'hv') + r(336, -20, 24, 3, 'm') + l(340, -17, 340, 0) + l(356, -17, 356, 0)) +
    G(-30, r(180, -30, 150, 5, 'm hv') + l(188, -25, 188, 0) + l(322, -25, 322, 0) + l(188, -6, 322, -6, 'th')) +
    G(-30, r(200, -33, 22, 3, 'm') + pa('M203 -33l2-16h16l1 16', 'm') + r(252, -37, 7, 7, 'm') + r(268, -33, 26, 3, 'm') + r(272, -36, 22, 3, 'm')),
  /* Design */
  () =>
    G(-86, r(150, -30, 124, 5, 'm hv') + l(158, -25, 158, 0) + l(266, -25, 266, 0) + l(158, -8, 266, -8, 'th')) +
    G(-86, r(158, -33, 68, 3, 'm') + r(162, -45, 46, 12, 'm') + pa('M208 -45L218 -50L218 -38L208 -33z', 'm') + pa('M162 -45L172 -50L218 -50L208 -45z', 'm') + [-41, -37].map((y) => l(164, y, 206, y, 'th')).join('')) +
    G(-86, r(176, -86, 22, 41, 'sec') + pa('M198 -86L206 -91L206 -50L198 -45z', 'm') + pa('M176 -86L184 -91L206 -91L198 -86z', 'm') + [-78, -70, -62, -54].map((y) => l(178, y, 196, y, 'th')).join('') + l(187, -84, 187, -47, 'th')) +
    G(-16, r(236, -100, 104, 58, 'm hv') + l(244, -54, 332, -54, 'hv')) +
    G(-16, r(246, -72, 16, 18, 'm') + [-66, -60].map((y) => l(248, y, 260, y, 'th')).join('')) +
    G(-16, r(266, -92, 24, 38, 'm') + r(271, -96, 14, 4, 'm') + [-84, -76, -68, -60].map((y) => l(268, y, 288, y, 'th')).join('') + [274, 282].map((x) => l(x, -90, x, -56, 'th')).join('')) +
    G(-16, r(294, -78, 34, 24, 'm') + [-72, -66, -60].map((y) => l(296, y, 326, y, 'th')).join('') + [304, 312, 320].map((x) => l(x, -76, x, -56, 'th')).join('')) +
    G(-16, l(244, -48, 332, -48, 'th') + l(244, -50, 244, -46, 'th') + l(332, -50, 332, -46, 'th')) +
    G(22, pap(352, -90, 24, 32, 5) + pap(382, -88, 26, 34, 5) + pap(414, -90, 24, 30, 4) + pin(364, -88) + pin(395, -86) + pin(426, -88)),
  /* Execute */
  () =>
    r(62, -16, 72, 4, 'sec') + [72, 92, 112].map((x) => r(x - 2, -12, 4, 12, 'm')).join('') + r(70, -20, 52, 4, 'm') + r(70, -24, 52, 4, 'm') + r(70, -28, 52, 4, 'm') +
    r(130, -16, 130, 4, 'sec') + [150, 170, 190, 210, 230].map((x) => l(x, -16, x, -12, 'th')).join('') +
    [140, 160, 180, 200, 220, 240, 258].map((x) => r(x - 2, -12, 4, 12, 'm')).join('') +
    [280, 300, 320, 340, 360, 380, 400, 420].map((x) => r(x - 2, -12, 4, 12, 'm') + r(x - 5, -14, 10, 2, 'm')).join('') +
    r(272, -8, 150, 4, 'm hv') + Array.from({ length: 15 }, (_, k) => l(278 + k * 10, -8, 278 + k * 10, -4, 'th')).join('') + r(402, -26, 22, 4, 'bl ds') +
    l(150, -100, 252, -100, 'hv') + l(150, -16, 252, -16, 'hv') + [156, 170, 184, 198, 212, 226, 246].map((x) => r(x - 1.5, -100, 3, 84, 'm')).join('') +
    r(198, -100, 14, 84, '', 'fill:url(#eo-sec)') + r(150, -100, 48, 84, 'm') + l(174, -100, 174, -16, 'th') + r(132, -26, 12, 10, 'm') + pa('M133 -26q5-8 10 0', 'th') + pa('M252 -16l5-14 5 14z', 'm') + l(254, -22, 260, -22, 'th') +
    r(222, -90, 24, 6, 'm') + r(222, -84, 24, 68, 'th ds') +
    l(262, -92, 452, -92, 'hv') + [272, 332, 392, 446].map((x) => l(x, -108, x, -92, 'th')).join('') + r(262, -92, 64, 3, 'm') + r(284, -89, 20, 2, 'bl') +
    [0, 1, 2, 3, 4, 5].map((k) => Array.from({ length: k === 5 ? 1 : 2 }, (_, n) => r(436 + (k % 2 ? -7 : 0) + n * 14, -8 * (k + 1), 14, 8, 'm br')).join('')).join('') + l(452, -41, 461, -41) + r(461, -44, 3, 3, 'm'),
  /* Handover */
  () =>
    G(-84, r(150, -36, 64, 36, 'm hv') + [-24, -12].map((y) => l(150, y, 214, y, 'th')).join('') + [-30, -18, -6].map((y) => l(174, y, 190, y)).join('') + r(156, -46, 52, 8, 'm') + ci(156, -42, 4, 'm') + ci(208, -42, 4, 'm') + r(156, -92, 52, 36, 'm hv') + r(166, -82, 12, 18, 'm') + r(182, -76, 16, 12, 'm') + l(160, -64, 204, -64, 'th')) +
    G(-52, r(228, -80, 44, 28, 'm hv') + [238, 250, 262].map((x) => ci(x, -73, 1.4, 'm bl') + ci(x, -66, 3, 'bl') + l(x, -63, x, -55, 'bl') + l(x, -57, x + 2.5, -57, 'bl')).join('')) +
    r(222, -22, 104, 4, 'm hv') + l(230, -18, 230, 0) + l(318, -18, 318, 0) + [0, 1, 2, 3].map((i) => r(232 + i * 8, -34 - (i % 2) * 2, 7, 12 + (i % 2) * 2, 'm')).join('') + r(270, -28, 28, 6, 'm') + r(302, -30, 18, 8, 'm bl') +
    G(14, r(344, -12, 64, 12, 'm') + r(358, -52, 36, 40, 'sec hv') + [-42, -32, -22].map((y) => l(364, y, 388, y, 'th')).join('') + r(364, -58, 36, 40, 'bl ds')) +
    G(10, r(424, -82, 30, 22, 'm hv') + l(430, -74, 448, -74, 'th') + l(430, -69, 448, -69, 'th') + ci(446, -64, 3, 'bl')),
  /* Operate */
  () =>
    G(-84, r(150, -84, 64, 44, 'm hv') + r(156, -78, 52, 32, 'th') + l(174, -78, 174, -46, 'th') + l(156, -62, 208, -62, 'th') + ci(165, -70, 1.8, 'm bl') + ci(190, -70, 1.8, 'm bl') + ci(165, -54, 1.8, 'm bl') + ci(196, -54, 1.8, 'm bl')) +
    G(-30, r(224, -100, 110, 44, 'm hv') + r(234, -92, 28, 16, 'm') + r(296, -92, 28, 16, 'm') + l(262, -86, 296, -86, 'bl hv') + l(262, -80, 296, -80, 'th') + ci(279, -86, 3, 'm bl') + ci(248, -66, 6, 'm') + l(248, -76, 248, -72) + l(254, -66, 310, -66, 'th') + l(310, -66, 310, -76, 'th')) +
    G(-30, r(200, -30, 150, 5, 'm hv') + l(208, -25, 208, 0) + l(342, -25, 342, 0)) +
    G(-30, r(220, -52, 28, 20, 'm') + l(234, -32, 234, -30) + l(224, -46, 244, -46, 'th') + l(224, -40, 238, -40, 'th')) +
    G(-30, r(256, -52, 28, 20, 'm') + l(270, -32, 270, -30) + l(260, -46, 280, -46, 'th') + l(260, -40, 274, -40, 'th') + r(296, -33, 22, 3, 'm')) +
    G(22, l(372, -84, 440, -84, 'hv') + [374, 382, 390, 398, 408].map((x, i) => r(x, -98 + (i % 2) * 2, 6, 14 - (i % 2) * 2, 'm')).join('')) +
    G(22, r(380, -60, 34, 60, 'm hv') + [-40, -20].map((y) => l(380, y, 414, y, 'th')).join('') + [-50, -30, -10].map((y) => l(392, y, 402, y, 'th')).join('')),
  /* Maintain */
  () =>
    r(66, -84, 40, 56, 'm hv') + l(86, -84, 86, -28, 'th') + [-76, -66, -56].map((y) => r(72, y, 6, 6, 'm bl')).join('') + r(84, -28, 4, 28, 'm') + r(70, -14, 24, 14, 'm') + r(98, -10, 18, 10, 'm') +
    cube(132, -62, 40, 62, 10, 'sec hv') + [-44, -26].map((y) => l(132, y, 172, y, 'th')).join('') +
    l(196, -84, 246, -84, 'hv') + r(200, -98, 14, 14, 'm') + r(218, -93, 12, 9, 'm') + r(234, -100, 12, 16, 'm') +
    r(196, -8, 64, 8, 'm') + r(200, -28, 30, 20, 'sec hv') + r(230, -32, 22, 24, 'm hv') + l(200, -18, 230, -18, 'th') +
    r(252, -26, 70, 6, 'm') + r(262, -30, 4, 14, 'm') + r(300, -30, 4, 14, 'm') + r(280, -34, 12, 18, 'm hv') + l(286, -34, 286, -44) + r(278, -47, 16, 3, 'm hv') +
    cube(322, -56, 62, 56, 12, 'sec hv') + [-40, -24].map((y) => l(322, y, 384, y, 'th')).join('') + r(330, -36, 20, 28, 'th') +
    r(300, -100, 160, 14, 'm hv') + [330, 380, 430].map((x) => l(x, -100, x, -86, 'th')).join('') + r(336, -86, 16, 20, 'm') +
    r(420, -16, 34, 16, 'm hv') + r(430, -20, 14, 4, 'm') + l(420, -9, 454, -9, 'th'),
  /* Optimise */
  () =>
    G(-84, r(150, -92, 120, 60, 'm hv') + [-76, -64, -52].map((y) => l(160, y, 260, y, 'th')).join('') + l(160, -40, 260, -40, 'th') + [14, 20, 17, 24, 19, 28, 22, 16].map((h, i) => r(164 + i * 11, -40 - h, 7, h, i === 5 ? 'sec' : 'm')).join('') + l(160, -62, 260, -62, 'bl ds')) +
    G(-16, r(282, -92, 48, 60, 'm hv') + r(288, -86, 36, 48, 'th') + l(288, -62, 324, -62, 'th') + l(306, -86, 306, -62, 'th') + r(290, -84, 14, 20, '', 'fill:url(#eo-sec)') + r(308, -60, 14, 20, '', 'fill:url(#eo-sec)')) +
    G(20, r(350, -30, 92, 5, 'm hv') + l(358, -25, 358, 0) + l(434, -25, 434, 0)) +
    G(20, r(372, -60, 22, 30, 'sec') + pa('M394 -60L400 -64L400 -34L394 -30z', 'm') + pa('M372 -60L378 -64L400 -64L394 -60z', 'm') + [-54, -46, -38].map((y) => l(374, y, 392, y, 'th')).join('')) +
    G(20, r(410, -33, 24, 3, 'm') + pa('M412 -33l2-14h16l1 14', 'm')),
  /* Renew */
  () =>
    l(66, -92, 146, -92, 'hv') + l(66, -4, 146, -4, 'th') + [70, 86, 102, 118, 134].map((x) => r(x - 1.5, -92, 3, 88, 'm')).join('') + l(70, -50, 134, -50, 'th') + r(70, -90, 30, 40, 'bl ds') +
    r(166, -6, 72, 6, 'm hv') + r(172, -12, 60, 6, 'm') + r(172, -18, 60, 6, 'sec') + r(172, -24, 60, 6, 'm') + pa('M242 0L254 0L270 -80L258 -80z', 'm') +
    r(290, -92, 54, 64, 'm hv') + r(296, -86, 42, 52, 'th') + l(317, -86, 317, -34, 'th') + l(296, -60, 338, -60, 'th') + r(284, -28, 66, 4, 'm hv') + r(298, -96, 54, 64, 'bl ds') +
    cube(372, -40, 40, 40, 10, 'sec hv') + l(372, -26, 412, -26, 'th') + r(364, -46, 46, 46, 'bl ds') +
    r(432, -12, 14, 12, 'm') + r(448, -12, 12, 12, 'm') + r(438, -24, 14, 12, 'm'),
]

function bld(b: number) {
  const o0 = b * 4
  let o = `<g style="--ph:var(--${b ? 'aim' : 'pim'})">`
  for (let k = 0; k <= 4; k++) {
    const y = k === 4 ? 60 : YB(k)
    o += k && k < 4 ? r(40, y, 444, 14, 'sec str') + r(516, y, 84, 14, 'sec str') : r(40, y, 560, 14, 'sec str')
  }
  o += r(40, 46, 560, 14, 'rm')
  for (let f = 0; f < 4; f++) {
    const i = o0 + f
    const y = YB(3 - f)
    o +=
      `<g class="flr" data-i="${i}" tabindex="0" role="button" aria-label="Stage ${i + 1}: ${S[i][0]}">` +
      r(52, y - 108, 414, 108, 'rm') + r(474, y - 108, 114, 108, 'rm2') + r(40, y - 108, 12, 16, 'sec str') + r(40, y - 30, 12, 30, 'sec str') + l(46, y - 92, 46, y - 30, 'bl') +
      r(588, y - 108, 12, 108, 'sec str') + r(466, y - 108, 8, 108, 'sec str') + r(480, y - 108, 40, 108, 'th') + r(488, y - 50, 24, 50, 'th') + pa(`M526 ${y - 2}L584 ${y - 54}L526 ${y - 106}`, 'th') +
      `<g transform="translate(0 ${y})">${CT[i]()}</g>` +
      r(52, y - 108, 414, 108, 'dk') + pa(`M150 ${y - 104}H370L430 ${y}H90z`, 'cone') + r(150, y - 106, 220, 4, 'led') +
      l(52, y - 6, 466, y - 6, 'th') + l(52, y, 466, y, 'al') + l(52, y - 108, 466, y - 108, 'al') +
      `</g>`
  }
  return (
    o +
    l(484, 74, 484, 548, 'cw') + l(516, 74, 516, 548, 'cw') +
    `<g class="car" data-car="${b}">` + r(486, 496, 28, 50, 'm hv', 'stroke:var(--ph)') + l(500, 496, 500, 546, 'th') + `</g></g>`
  )
}

const WORLD_HTML =
  bld(0) +
  `<g transform="translate(740 0)">${bld(1)}</g>` +
  r(-60, 562, 1460, 44, 'soil') + l(-60, 548, 40, 548, 'hv') + l(600, 548, 780, 548, 'hv') + l(1340, 548, 1400, 548, 'hv') +
  /* record continuity: PIM handover -> AIM */
  pa('M600 494H690V128H778', 'bl flow link') + pa('M770 122l8 6-8 6', 'bl link')

/* ------------------------------------------------------------------ */
/* Styles (scoped under .eo so nothing leaks into the host page)       */
/* The section is always black, like Platform, so only dark values.    */
/* The font is inherited from the site (no extra font import).         */
/* Animations always run: prefers-reduced-motion is intentionally      */
/* not honoured here.                                                  */
/* ------------------------------------------------------------------ */

const CSS = `
.eo{--ink:#fff;--mute:#a3a3a3;--floor:#131313;--rm:#2a2a2a;--rm2:#202020;--st:#c4ccd3;--slab:#3a3a3a;--line:#3d3d3d;--pim:#00a6f4;--aim:#d6ecf8;--panel:#333;--offo:.64;--tp:#fff;--ta:#0a3a52;box-sizing:border-box}

/* ---- layout: same grid areas as Platform ---- */
.eo .eo-grid{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"head" "scene" "info";gap:32px}
.eo .eo-head{grid-area:head}
.eo .info{grid-area:info;min-width:0}
.eo svg{display:block;width:100%;height:auto}
.eo .scene{grid-area:scene;width:100%;min-width:0;overflow:hidden;border:0;background:transparent}
@media (min-width:${LAYOUT_BREAKPOINT}px){
  .eo .eo-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"head head" "scene info";grid-template-rows:auto auto;column-gap:64px;row-gap:0;align-items:start}
  .eo .eo-head{margin-bottom:48px}
  .eo .scene{align-self:start}
  .eo .info{margin-top:0;margin-left:clamp(0px,calc((100vw - 1100px)*.12),160px)}
}
@media (min-width:1280px){.eo .eo-grid{column-gap:80px}}

/* ---- scene ---- */
.eo .world{transition:transform 1.1s cubic-bezier(.65,0,.35,1)}
.eo .world.aim{transform:translateX(-740px)}
.eo .car{transition:transform .7s ease-in-out}
.eo .flr{cursor:pointer;outline:none}
.eo .flr:focus-visible .al{opacity:1;stroke:var(--ink)}
.eo .dk{rx:0;fill:#000;stroke:none;opacity:var(--offo);transition:opacity .35s;pointer-events:none}
.eo .flr.on .dk{opacity:0}
.eo .cone{fill:var(--ph);stroke:none;opacity:0;transition:opacity .35s;pointer-events:none}
.eo .flr.on .cone{opacity:.08}
.eo .led{rx:0;fill:var(--mute);stroke:none;transition:fill .3s,filter .3s}
.eo .flr.on .led{fill:var(--ph);filter:drop-shadow(0 0 5px var(--ph))}
.eo .al{opacity:0;transition:opacity .35s}
.eo .flr.on .al{opacity:1}
.eo .link{fill:none;opacity:.55;stroke-width:2.4}
.eo .scene[data-p="3"] .link,.eo .scene[data-p="4"] .link{opacity:1;stroke-width:3.5}
.eo .rbar{transform-origin:0 0;transition:transform .7s ease-in-out,fill .4s}
.eo .o{fill:none;stroke:var(--st);stroke-width:1.1;stroke-linejoin:round;stroke-linecap:round}
.eo rect{rx:0}
.eo .m{fill:var(--panel)}
.eo .rm{fill:var(--rm);rx:0}
.eo .rm2{fill:var(--rm2);rx:0}
.eo .sec{fill:var(--slab)}
.eo .soil{fill:var(--line);opacity:.4;stroke:none;rx:0}
.eo .th{stroke-width:.6;opacity:.5}
.eo .str{stroke-width:2}
.eo .cw{stroke-width:2.4}
.eo .bl{stroke:var(--pim)}
.eo .ds{stroke-dasharray:5 5}
.eo .hv{stroke-width:1.7}
.eo .flow{stroke-dasharray:8 6;animation:eo-flow 2.6s linear infinite}
@keyframes eo-flow{to{stroke-dashoffset:-14}}

/* ---- tabs + stage list ---- */
.eo .tabs{display:inline-flex;max-width:100%;border:1px solid var(--pim);border-radius:8px;overflow:hidden}
.eo .info{--u:clamp(9.5px,1.6vw,12px)}
@media (min-width:${LAYOUT_BREAKPOINT}px){.eo .info{--u:clamp(8.5px,.8vw,14px)}}
.eo .tab{white-space:nowrap;font:inherit;font-size:calc(var(--u)*1.2);color:var(--ink);background:none;border:0;padding:calc(var(--u)*.7) calc(var(--u)*1);cursor:pointer}
.eo .tab.on{background:var(--c);color:var(--t)}
.eo .tab:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.eo .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
.eo .stg{margin:16px 0 0;max-width:640px}
@media (min-width:${LAYOUT_BREAKPOINT}px){.eo .stg{max-width:none}}
.eo .sc{box-sizing:border-box;height:var(--rh,auto);display:flex;flex-direction:column;justify-content:center;padding:calc(var(--u)*.5) 0 calc(var(--u)*.5) calc(var(--u)*1.5);border-left:3px solid var(--line);cursor:pointer;opacity:.5;transition:opacity .3s,border-color .3s;outline:none}
.eo .sc:hover,.eo .sc:focus-visible{opacity:.85}
.eo .sc:focus-visible{outline:2px solid #08a9ed;outline-offset:2px}
.eo .sc.cur{opacity:1;border-left-color:var(--c)}
.eo .sc h3{margin:0;font-size:calc(var(--u)*1.8);font-weight:600;line-height:1.15}
.eo .sg{margin:3px 0 0;font-size:calc(var(--u)*1.2);color:var(--ink)}
.eo .sc .chips{margin-top:calc(var(--u)*.6);gap:calc(var(--u)*.4)}
.eo .chip{background:var(--c);color:var(--t);border:0;border-radius:3px;padding:calc(var(--u)*.15) calc(var(--u)*.55);font-size:calc(var(--u)*1.05);line-height:1.5}
`

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function OneRecordEightStages() {
  const [p, setP] = useState(0)
  const [hold, setHold] = useState(false)
  const [tick, setTick] = useState(0)

  const [visible, setVisible] = useState(false) // section is on screen

  const sectionRef = useRef<HTMLElement>(null)
  const sceneRef = useRef<SVGSVGElement>(null)
  const stepsRef = useRef<HTMLDivElement>(null)

  const col = phase(p)

  const go = (n: number) => setP(n)
  const jump = (f: number) => {
    setTick((t) => t + 1) // restarts the auto-advance timer even when f === p
    go(f)
  }

  /* only run while the section is on screen; restart from stage 1 on first entry */
  useEffect(() => {
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    let seen = false
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting)
        if (entry.isIntersecting && !seen) {
          seen = true
          setP(0)
          setTick((t) => t + 1)
        }
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  /* auto-advance: runs while visible, pauses while a floor or card is hovered */
  useEffect(() => {
    if (!visible || hold) return
    const t = window.setTimeout(() => go(p < 7 ? p + 1 : 0), GAP)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, hold, tick, visible])

  /* sync the generated SVG with the current stage */
  useEffect(() => {
    const sv = sceneRef.current
    if (!sv) return
    sv.querySelectorAll('.flr').forEach((g) => g.classList.toggle('on', Number(g.getAttribute('data-i')) === p))
    const c0 = sv.querySelector<SVGGElement>('[data-car="0"]')
    const c1 = sv.querySelector<SVGGElement>('[data-car="1"]')
    if (c0) c0.style.transform = `translateY(${-(3 - Math.min(p, 3)) * FH}px)`
    if (c1) c1.style.transform = `translateY(${-(3 - Math.max(p - 4, 0)) * FH}px)`
  }, [p])

  /* line the floors of the building up with the stage cards.
     The text column stays where it is; the drawing is pushed down so that
     floor 1 starts at the top of card 1. The column gap is not touched.
     Re-measured after web fonts load, because on a live host the fonts
     arrive late and shift the layout. */
  useEffect(() => {
    const align = () => {
      const sv = sceneRef.current
      const st = stepsRef.current
      if (!sv || !st) return
      if (window.innerWidth < LAYOUT_BREAKPOINT) {
        sv.style.marginTop = ''
        st.style.marginTop = ''
        st.style.setProperty('--rh', 'auto')
        return
      }
      sv.style.marginTop = '0px'
      st.style.marginTop = ''
      const R = sv.getBoundingClientRect()
      const k = R.height / 620 // svg units -> px
      const d = st.getBoundingClientRect().top - (R.top + 74 * k) // list top minus floor-1 top
      sv.style.marginTop = Math.max(d, 0) + 'px' // list is lower: push the drawing down
      if (d < 0) st.style.marginTop = 16 - d + 'px' // list is higher: push the list down
      st.style.setProperty('--rh', FH * k + 'px')
    }
    align()
    document.fonts?.ready.then(align)
    const observer = new ResizeObserver(align)
    if (sceneRef.current) observer.observe(sceneRef.current)
    if (stepsRef.current) observer.observe(stepsRef.current)
    window.addEventListener('resize', align)
    window.addEventListener('load', align)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', align)
      window.removeEventListener('load', align)
    }
  }, [])

  const onWorldClick = (e: MouseEvent<SVGGElement>) => {
    const f = (e.target as Element).closest('.flr')
    if (f) jump(Number(f.getAttribute('data-i')))
  }
  const onWorldKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    const f = (e.target as Element).closest('.flr')
    if (f) {
      e.preventDefault()
      jump(Number(f.getAttribute('data-i')))
    }
  }
  const onStepKey = (e: KeyboardEvent<HTMLDivElement>, i: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      jump(i)
    }
  }
  
  const onWorldOver = (e: React.PointerEvent<SVGGElement>) => {
    if (e.pointerType !== 'mouse') return
    const f = (e.target as Element).closest('.flr')
    if (f) {
      setP(Number(f.getAttribute('data-i')))
      setHold(true)
    } else {
      setHold(false)
    }
  }
  const onWorldLeave = (e: React.PointerEvent<SVGGElement>) => {
    if (e.pointerType === 'mouse') setHold(false)
  }
  const onCardEnter = (e: React.PointerEvent, i: number) => {
    if (e.pointerType !== 'mouse') return
    setP(i)
    setHold(true)
  }
  const onCardLeave = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') setHold(false)
  }

  const b0 = p < 4 ? 0 : 4
  const tabs = ['While you build - PIM', 'After you build - AIM']

  return (
    <section ref={sectionRef} id="eight-stages" className="eo bg-black px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <style>{CSS}</style>

      <div className="eo-grid mx-auto w-full max-w-[1600px]">
        <div className="eo-head">
          <p className="mb-5 text-sm uppercase tracking-wide text-[#08b5f5] sm:mb-8 sm:text-base">One record. Eight stages.</p>
          <h2 className="landing-card-heading max-w-[700px] leading-[1.08] tracking-tight">
            Information Moves<br className="hidden sm:block" /> With The <span className="text-[#08a9ed]">Asset</span>.
          </h2>
          <p className="mt-6 max-w-[750px] text-lg leading-7 text-white/85 sm:mt-8 sm:text-xl">
            Stages and information flows follow ISO 19650. What the design team writes in week one is what the facility manager reads in year twenty.
          </p>
        </div>

        <svg
          ref={sceneRef}
          className="scene"
          viewBox="0 0 640 620"
          role="img"
          aria-label={`Stage ${p + 1}, ${S[p][0]}: ${S[p][3]}`}
          data-p={p}
          style={{ '--ph': `var(--${col})` } as CSSProperties}
        >
          <defs>
            <pattern id="eo-sec" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="7" stroke="var(--mute)" strokeWidth="1" opacity=".7" />
            </pattern>
            <pattern id="eo-soil" width="14" height="10" patternUnits="userSpaceOnUse">
              <path d="M2 3h4M9 8h3M7 1l2 2" stroke="var(--mute)" strokeWidth="1" opacity=".5" fill="none" />
            </pattern>
          </defs>
          {/* the outer translate moves the whole building to the right */}
          <g transform="translate(24 0)">
            <g
              className={`o world${p >= 4 ? ' aim' : ''}`}
              onClick={onWorldClick}
              onKeyDown={onWorldKey}
              onPointerOver={onWorldOver}
              onPointerLeave={onWorldLeave}
              dangerouslySetInnerHTML={{ __html: WORLD_HTML }}
            />
          </g>
          <g style={{ stroke: 'none' }}>
            <rect x="0" y="617" width="640" height="3" style={{ fill: 'var(--line)' }} />
            <rect className="rbar" x="0" y="617" width="640" height="3" style={{ transform: `scaleX(${(p + 1) / 8})`, fill: `var(--${col})` }} />
          </g>
        </svg>

        <div className="info">
          <div className="tabs">
            {tabs.map((label, i) => (
              <button
                key={label}
                type="button"
                className={`tab${(p < 4 ? 0 : 1) === i ? ' on' : ''}`}
                style={{ '--c': `var(--${i ? 'aim' : 'pim'})`, '--t': `var(--t${i ? 'a' : 'p'})` } as CSSProperties}
                onClick={() => jump(i * 4)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="stg" ref={stepsRef}>
            {S.slice(b0, b0 + 4).map((s, k) => {
              const i = b0 + k
              const c = phase(i)
              return (
                <div
                  key={s[0]}
                  className={`sc${i === p ? ' cur' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-label={`Stage ${i + 1}: ${s[0]}`}
                  style={{ '--c': `var(--${c})`, '--t': `var(--t${c[0]})` } as CSSProperties}
                  onClick={() => jump(i)}
                  onKeyDown={(e) => onStepKey(e, i)}
                  onPointerEnter={(e) => onCardEnter(e, i)}
                  onPointerLeave={onCardLeave}
                >
                  <h3>{s[0]}</h3>
                  <p className="sg">{s[1]}</p>
                  <div className="chips">
                    {s[2].map((chip) => (
                      <span key={chip} className="chip">{chip}</span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}