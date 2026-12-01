import { useEffect, useRef, useState, type CSSProperties } from 'react'

// size: units per side. filled: solid units. upTo: solid + faded units (used for a range).
const stats = [
  {
    value: '57%',
    size: 10,
    description: 'of the yearly cost of lost and re-entered information arises in operation, after handover.',
  },
  {
    value: '2/3',
    size: 9,
    description: 'of the cost of poor data exchange falls on owners and operators.',
  },
  {
    value: '60-80%',
    size: 10,
    description: 'of a building’s life cycle cost is operation and maintenance.',
  },
]

function getUnits(value: string, size: number) {
  const total = size * size
  const toUnits = (share: number) => Math.round(share * total)

  if (value.includes('/')) {
    const [top, bottom] = value.split('/').map(Number)
    const units = toUnits(top / bottom)
    return { filled: units, upTo: units }
  }

  const [low, high = low] = value.replace(/%/g, '').split(/[-–]/).map(Number)
  return { filled: toUnits(low / 100), upTo: toUnits(high / 100) }
}

const styles = `
.sp-unit { opacity: 0; transform: translateY(-12px); }
[data-on="true"] .sp-unit {
  opacity: 1;
  transform: translateY(0);
  transition: opacity .35s ease-out, transform .45s cubic-bezier(.3, 1.4, .5, 1);
  transition-delay: var(--delay);
}

.sp-lift { transition: transform .2s ease-out, filter .2s ease-out; }
.sp-card, .sp-number { transition: opacity .3s, transform .3s; }

/* Hover effects, only for devices with a mouse or trackpad */
@media (hover: hover) {
  /* 1. A wave runs across the hovered plot */
  .sp-card:hover .sp-wave { animation: sp-wave .6s ease-in-out; animation-delay: var(--wave); }
  /* 2. The unit under the cursor lifts and brightens */
  .sp-unit:hover .sp-lift { transform: translateY(-9px); filter: brightness(1.35); }
  /* 3. The number rises and the other plots dim */
  .sp-card:hover .sp-number { transform: translateY(-4px); }
  .sp-grid:has(.sp-card:hover) .sp-card:not(:hover) { opacity: .35; }
}

@keyframes sp-wave {
  50% { transform: translateY(-7px); filter: brightness(1.25); }
}

@media (prefers-reduced-motion: reduce) {
  .sp-unit { opacity: 1; transform: none; transition: none !important; }
  .sp-card:hover .sp-wave { animation: none; }
  .sp-card:hover .sp-number, .sp-unit:hover .sp-lift { transform: none; }
  .sp-lift, .sp-card, .sp-number { transition: none; }
}
`

function SitePlan({ size, filled, upTo }: { size: number; filled: number; upTo: number }) {
  const centerX = 110
  const half = 100 / size // half the width of one grid cell
  const unit = half * 0.8 // half the width of one unit
  const depth = 7

  return (
    <svg viewBox="0 0 220 144" className="block h-auto w-full" aria-hidden="true">
      {/* Ground slab */}
      <polygon points="110,18 218,72 110,126 2,72" fill="none" stroke="#5b5b63" />
      <polygon points="2,72 110,126 110,138 2,84" fill="#888780" fillOpacity=".25" />
      <polygon points="110,126 218,72 218,84 110,138" fill="#888780" fillOpacity=".14" />

      {Array.from({ length: size * size }, (_, i) => {
        const row = Math.floor(i / size)
        const col = i % size
        const x = centerX + (col - row) * half
        const y = 22 + (col + row) * (half / 2) + half / 2
        const e = unit / 2

        return (
          <g key={i}>
            <polygon points={`${x},${y - e} ${x + unit},${y} ${x},${y + e} ${x - unit},${y}`} fill="none" stroke="#2e2e33" />

            {i < upTo && (
              <g className="sp-unit" style={{ transitionDelay: `${i * 18}ms` }}>
                {/* Invisible, still target so the lifted unit doesn't flicker */}
                <polygon
                  points={`${x},${y - e - depth} ${x + unit},${y - depth} ${x + unit},${y} ${x},${y + e} ${x - unit},${y} ${x - unit},${y - depth}`}
                  fill="transparent"
                />
                <g className="sp-wave" style={{ '--wave': `${(row + col) * 35}ms` } as CSSProperties}>
                  <g className="sp-lift">
                    <g opacity={i < filled ? 1 : 0.35}>
                      <polygon points={`${x - unit},${y - depth} ${x},${y + e - depth} ${x},${y + e} ${x - unit},${y}`} fill="#0369a1" />
                      <polygon points={`${x},${y + e - depth} ${x + unit},${y - depth} ${x + unit},${y} ${x},${y + e}`} fill="#075985" />
                      <polygon points={`${x},${y - e - depth} ${x + unit},${y - depth} ${x},${y + e - depth} ${x - unit},${y - depth}`} fill="#38bdf8" />
                    </g>
                  </g>
                </g>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

function SiteStat({ stat }: { stat: (typeof stats)[number] }) {
  const ref = useRef<HTMLElement>(null)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (!('IntersectionObserver' in window)) {
      setOn(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setOn(true)
        observer.disconnect()
      },
      { threshold: 0.35 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <article ref={ref} data-on={on} className="sp-card mx-auto flex w-full max-w-[420px] flex-col items-center text-center">
      <SitePlan size={stat.size} {...getUnits(stat.value, stat.size)} />
      <p className="sp-number mt-8 text-5xl font-bold leading-none tracking-tight text-[#08a9ed] sm:text-6xl">{stat.value}</p>
      <p className="mt-5 max-w-[360px] text-lg leading-[1.65] text-white/90">{stat.description}</p>
    </article>
  )
}

export default function Information() {
  return (
    <section id="information-problem" className="bg-[#0a0a0a] px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <style>{styles}</style>
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="mb-8 text-base uppercase tracking-wide text-[#08b5f5]">The information problem</p>
        <h2 className="landing-card-heading max-w-[950px] leading-[1.08] tracking-tight">
          The Project Ends. <br className="hidden sm:block" /> The <span className="text-[#08a9ed]">Information</span><br className="hidden sm:block" /> Shouldn’t.
        </h2>
        <p className="mt-8 max-w-[900px] text-xl leading-[1.65] text-white/85 sm:text-xl">
          Many teams create information, in many tools, and much of it is lost at handover. Yatzar Manage carries it forward into the working life of the asset.
        </p>

        <div className="sp-grid mx-auto mt-20 grid max-w-[1600px] grid-cols-1 gap-16 lg:grid-cols-3 lg:gap-10">
          {stats.map((stat) => (
            <SiteStat key={stat.value} stat={stat} />
          ))}
        </div>
      </div>
    </section>
  )
}