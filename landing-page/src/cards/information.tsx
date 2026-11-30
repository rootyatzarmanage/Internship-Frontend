import { useEffect, useId, useRef, useState } from 'react'

const stats = [
  {
    value: '57%',
    description: 'of the yearly cost of lost and re-entered information arises in operation, after handover.',
  },
  {
    value: '2/3',
    description: 'of the cost of poor data exchange falls on owners and operators.',
  },
  {
    value: '60-80%',
    description: 'of a building’s life cycle cost is operation and maintenance.',
  },
]

// Animation timeline: blueprint (0s) → cement (0.7s) → brick (2.1s) → lights (3.3s)
const styles = `
.bs-base, .bs-fx { transition: opacity .3s; }
.bs-fx { opacity: 0; }
[data-on="true"] .bs-base { opacity: 0; }
[data-on="true"] .bs-fx { opacity: 1; }

.bs-line { stroke-dasharray: 600; stroke-dashoffset: 600; }
[data-on="true"] .bs-line { stroke-dashoffset: 0; transition: stroke-dashoffset 1.4s ease-out; }

.bs-cement { transform: translateY(130%); }
[data-on="true"] .bs-cement { transform: translateY(0); transition: transform 1.3s ease-out .7s; }

.bs-brick, .bs-light { clip-path: inset(100% 0 0 0); }
[data-on="true"] .bs-brick { clip-path: inset(0 0 0 0); transition: clip-path 1s steps(8) 2.1s; }
[data-on="true"] .bs-light { clip-path: inset(0 0 0 0); transition: clip-path 1.1s steps(7) 3.3s; }

@media (prefers-reduced-motion: reduce) {
  .bs-base, .bs-fx, .bs-line, .bs-cement, .bs-brick, .bs-light { transition: none !important; }
  [data-on="true"] .bs-base { opacity: 1; }
  [data-on="true"] .bs-fx { opacity: 0; }
}
`

function BuildNumber({ value, active }: { value: string; active: boolean }) {
  const id = useId().replace(/:/g, '')
  const text = { x: 0, y: '88%' }

  return (
    <svg
      aria-hidden="true"
      data-on={active}
      className="block h-[60px] w-full overflow-visible text-6xl font-bold tracking-tight sm:h-[68px] sm:text-[68px]"
    >
      <defs>
        <pattern id={`${id}-cement`} width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="#8f8d86" />
          <circle cx="3" cy="4" r="1.8" fill="#bcbab2" />
          <circle cx="10" cy="10" r="2.2" fill="#6f6d67" />
        </pattern>
        <pattern id={`${id}-brick`} width="20" height="14" patternUnits="userSpaceOnUse">
          <rect width="20" height="14" fill="#08a9ed" />
          <path d="M0 .5H20M0 7.5H20M5 0V7M15 7V14" stroke="#0c4a6e" strokeWidth="1.5" />
        </pattern>
        <pattern id={`${id}-light`} width="8" height="10" patternUnits="userSpaceOnUse">
          <rect width="8" height="10" fill="#075985" />
          <rect x="1.5" y="2" width="5" height="6" fill="#ffe29a" />
        </pattern>
        <clipPath id={`${id}-clip`}>
          <text {...text}>{value}</text>
        </clipPath>
      </defs>

      <text {...text} className="bs-base" fill="#08a9ed">{value}</text>

      <g className="bs-fx">
        <g clipPath={`url(#${id}-clip)`}>
          <g className="bs-cement">
            <path
              d="M-20 8Q5 0 30 8T80 8T130 8T180 8T230 8T280 8T330 8T380 8V100H-20Z"
              fill={`url(#${id}-cement)`}
            />
          </g>
        </g>
        <g className="bs-brick">
          <text {...text} fill={`url(#${id}-brick)`}>{value}</text>
        </g>
        <g className="bs-light">
          <text {...text} fill={`url(#${id}-light)`}>{value}</text>
        </g>
        <text {...text} className="bs-line" fill="none" stroke="#7dd3fc" strokeWidth="1.2">{value}</text>
      </g>
    </svg>
  )
}

export default function Information() {
  const sectionRef = useRef<HTMLElement>(null)
  const [scrollActive, setScrollActive] = useState<string | null>(null)
  const [hoverActive, setHoverActive] = useState<string | null>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section || !('IntersectionObserver' in window)) return

    let timer: number | undefined
    let cancelled = false
    const playNext = (index: number) => {
      if (cancelled || index >= stats.length) return

      const value = stats[index].value
      setScrollActive(value)
      timer = window.setTimeout(() => {
        setScrollActive((current) => (current === value ? null : current))
        timer = window.setTimeout(() => playNext(index + 1), 300)
      }, 4400)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return

      observer.disconnect()
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) playNext(0)
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })

    observer.observe(section)
    return () => {
      cancelled = true
      observer.disconnect()
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [])

  return (
    <section ref={sectionRef} id="information-problem" className="bg-[#0a0a0a] px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <style>{styles}</style>
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="mb-8 text-base uppercase tracking-wide text-[#08b5f5]">The information problem</p>
        <h2 className="landing-card-heading max-w-[950px] leading-[1.08] tracking-tight">
          The Project Ends. <br className="hidden sm:block" /> The <span className="text-[#08a9ed]">Information</span><br className="hidden sm:block" /> Shouldn’t.
        </h2>
        <p className="mt-8 max-w-[900px] text-xl leading-[1.65] text-white/85 sm:text-xl">
          Many teams create information, in many tools, and much of it is lost at handover. Yatzar Manage carries it forward into the working life of the asset.
        </p>

        <div className="mt-20 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
          {stats.map((stat) => (
            <article
              key={stat.value}
              tabIndex={0}
              className="cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#08a9ed]"
              onPointerEnter={(event) => event.pointerType !== 'touch' && setHoverActive(stat.value)}
              onPointerLeave={(event) => event.pointerType !== 'touch' && setHoverActive(null)}
              onPointerUp={(event) => event.pointerType === 'touch' && setHoverActive((current) => (current === stat.value ? null : stat.value))}
              onFocus={(event) => event.currentTarget.matches(':focus-visible') && setHoverActive(stat.value)}
              onBlur={() => setHoverActive(null)}
            >
              <p className="leading-none">
                <span className="sr-only">{stat.value}</span>
                <BuildNumber value={stat.value} active={scrollActive === stat.value || hoverActive === stat.value} />
              </p>
              <p className="mt-7 max-w-[470px] text-xl leading-[1.65] text-white/90">{stat.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}