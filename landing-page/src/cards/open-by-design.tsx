import type { CSSProperties, ReactNode } from 'react'
import isoLogo from '../assets/standards/iso-19650.png'
import ifcLogo from '../assets/standards/ifc.png'
import bcfLogo from '../assets/standards/bcf.png'
import idsLogo from '../assets/standards/ids.png'
import openbimLogo from '../assets/standards/openbim.png'

type Principle = {
  title: string
  description: string
  tags: string
  tilt: string
  fixing: 'pin' | 'tape'
  icon: ReactNode
}

const iconProps = {
  width: 26,
  height: 26,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

const principles: Principle[] = [
  {
    title: 'openBIM workflow',
    description: 'Data moves in IFC, BCF, IDS and COBie.',
    tags: 'IFC · BCF · IDS · COBie',
    tilt: '-2deg',
    fixing: 'pin',
    icon: (
      <svg {...iconProps}>
        <path d="M4 8h13l-3-3M20 16H7l3 3" />
      </svg>
    ),
  },
  {
    title: 'ISO 19650',
    description: 'Project and asset information organised around defined requirements and lifecycle stages.',
    tags: 'Requirements · Lifecycle',
    tilt: '1.2deg',
    fixing: 'tape',
    icon: (
      <svg {...iconProps}>
        <path d="M12 3 3 8l9 5 9-5-9-5zM3 13l9 5 9-5" />
      </svg>
    ),
  },
  {
    title: 'Built for India',
    description: 'Designed with Indian project, procurement and commercial workflows in mind.',
    tags: 'Projects · Procurement · Commercial',
    tilt: '-1deg',
    fixing: 'pin',
    icon: (
      <svg {...iconProps}>
        <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </svg>
    ),
  },
]

const standards: { name: string; logo?: string }[] = [
  { name: 'ISO 19650', logo: isoLogo },
  { name: 'IFC 4.3', logo: ifcLogo },
  { name: 'BCF', logo: bcfLogo },
  { name: 'IDS', logo: idsLogo },
  { name: 'openBIM', logo: openbimLogo },
]

const motionCss = `
.obd-note{transform-origin:50% 0;animation:obd-sway 7s ease-in-out infinite}
.obd-note:nth-child(1){animation-delay:-1s}
.obd-note:nth-child(3){animation-duration:8.5s;animation-delay:-3s}
.obd-note.obd-taped{animation:obd-flutter 5.5s ease-in-out infinite}
.obd-note:hover{animation-play-state:paused}
.obd-paper{transition:transform .45s cubic-bezier(.2,.8,.2,1),box-shadow .45s;box-shadow:0 14px 28px rgba(0,0,0,.55),0 2px 4px rgba(0,0,0,.4)}
.obd-note:hover .obd-paper{transform:translateY(-10px) rotate(calc(var(--r) * -1)) scale(1.02);box-shadow:0 34px 50px rgba(0,0,0,.6),0 4px 8px rgba(0,0,0,.35)}
.obd-paper::after{content:"";position:absolute;right:0;bottom:0;width:28px;height:28px;background:linear-gradient(135deg,#E9EAEB 50%,#C9CBCE 50%);box-shadow:-2px -2px 4px rgba(0,0,0,.12)}
.obd-tag{transform-origin:50% 0;animation:obd-settle 9s ease-in-out infinite}
.obd-tag:nth-child(2n){animation-delay:-3s}
.obd-tag:nth-child(3n){animation-delay:-6s}
.obd-tag:hover{animation-play-state:paused}
.obd-tag:hover .obd-tile{transform:translateY(-2px)}
.obd-board{background-image:linear-gradient(rgba(8,169,237,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(8,169,237,.06) 1px,transparent 1px);background-size:24px 24px}
@keyframes obd-sway{0%,100%{transform:rotate(calc(var(--r) - .9deg))}50%{transform:rotate(calc(var(--r) + .9deg))}}
@keyframes obd-flutter{0%,100%{transform:perspective(900px) rotate(var(--r)) rotateX(0)}35%{transform:perspective(900px) rotate(var(--r)) rotateX(7deg) translateY(-3px)}60%{transform:perspective(900px) rotate(var(--r)) rotateX(2deg)}}
@keyframes obd-settle{0%,100%{transform:rotate(-.4deg)}50%{transform:rotate(.4deg)}}
@media (max-width:767px){.obd-note{--r:0deg !important}}
@media (prefers-reduced-motion:reduce){.obd-note,.obd-tag{animation:none}.obd-note{transform:rotate(var(--r))}.obd-paper,.obd-tile{transition:none}}
`

export default function OpenByDesign() {
  return (
    <section id="open-by-design" className="bg-[#171717] px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <style>{motionCss}</style>
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="mb-8 text-base uppercase tracking-wide text-[#08b5f5]">Open by design</p>
        <h2 className="landing-card-heading max-w-[1000px] leading-[1.08] tracking-tight">
          Built Around Information,<br className="hidden sm:block" /> Not <span className="text-[#08a9ed]">Lock-In</span>.
        </h2>
        <div className="obd-board relative mt-14 border border-[#5B6066] bg-[#0f0f0f] px-5 pb-12 pt-14 outline outline-1 outline-offset-[6px] outline-[#2A2D31] sm:px-8 sm:pt-16 lg:mt-16 lg:px-14 lg:pb-14 lg:pt-20">
          <span className="absolute left-3 top-3 font-mono text-[11px] text-[#8E9399] sm:left-4">+3.60</span>
          <span className="absolute bottom-3 left-3 font-mono text-[11px] text-[#8E9399] sm:left-4">+0.00</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute left-0 top-0 hidden h-[200px] w-full lg:block"
          >
            <path
              d="M18 35 Q34 66 50 51 Q66 36 82 35"
              fill="none"
              stroke="#08a9ed"
              strokeWidth="1.25"
              strokeDasharray="5 6"
              vectorEffect="non-scaling-stroke"
              opacity=".7"
            />
          </svg>

          <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-10 lg:grid-cols-3 lg:gap-12">
            {principles.map((p, i) => (
              <article
                key={p.title}
                style={{ '--r': p.tilt } as CSSProperties}
                className={`obd-note relative ${p.fixing === 'tape' ? 'obd-taped lg:mt-7' : ''} ${
                  i === 2 ? 'md:col-span-2 md:mx-auto md:w-[calc(50%-20px)] lg:col-span-1 lg:w-auto' : ''
                }`}
              >
                {p.fixing === 'pin' ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-[-9px] z-10 block h-[18px] w-[18px] -translate-x-1/2 rounded-full border-2 border-[#0E0E0E] bg-[#08a9ed]"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-[-14px] z-10 block h-[26px] w-[112px] -translate-x-1/2 -rotate-3 border-x border-dashed border-white/35 bg-[#08a9ed]/40"
                  />
                )}
                <div className="obd-paper relative flex h-full flex-col gap-3.5 rounded-sm bg-[#E9EAEB] px-6 pb-7 pt-10 text-[#141414] sm:px-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#4F5257]">
                      {String(i + 1).padStart(2, '0')} / {String(principles.length).padStart(2, '0')}
                    </span>
                    {p.icon}
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight sm:text-[26px]">{p.title}</h3>
                  <p className="text-base leading-[1.5] text-[#35383C]">{p.description}</p>
                  <p className="mt-auto border-t border-[#C4C6C9] pt-3 font-mono text-[11px] uppercase tracking-wide text-[#4F5257]">
                    {p.tags}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* Standards + title block */}
          <div className="mt-16 flex flex-col gap-10 lg:mt-20">
            <div className="flex flex-col gap-5">
              <p className="font-mono text-xs text-[#A3A3A3]">PINNED STANDARDS</p>
              {/* Tiles shrink with the viewport: 80px on phones up to 152px on wide screens */}
              <ul aria-label="Supported standards" className="flex flex-wrap gap-3 pt-2 sm:gap-4 lg:gap-5">
                {standards.map((s) => (
                  <li key={s.name} className="obd-tag relative w-[clamp(80px,11vw,152px)]">
                    <span
                      aria-hidden="true"
                      className="absolute left-1/2 top-[-6px] z-10 block h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#0E0E0E] bg-[#08a9ed] lg:top-[-7px] lg:h-3.5 lg:w-3.5"
                    />
                    <figure className="obd-tile m-0 flex aspect-[5/4] w-full items-center justify-center overflow-hidden rounded border border-[#08a9ed] bg-white p-2.5 shadow-[0_6px_14px_rgba(0,0,0,.5)] transition-transform duration-300 sm:p-3 lg:p-4 lg:shadow-[0_10px_20px_rgba(0,0,0,.5)]">
                      {s.logo ? (
                        <img src={s.logo} alt={s.name} loading="lazy" className="block h-full w-full object-contain" />
                      ) : (
                        <figcaption className="text-center text-[clamp(12px,1.4vw,18px)] font-bold leading-tight text-[#141414]">{s.name}</figcaption>
                      )}
                    </figure>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}