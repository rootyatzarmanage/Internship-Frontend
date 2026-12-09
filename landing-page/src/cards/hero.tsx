import { useLayoutEffect, useRef } from 'react'
import { Link } from '@tanstack/react-router'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import InfinityLoop from '../components/animations/infinity-loop'

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const hero = heroRef.current
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    gsap.registerPlugin(SplitText)
    const lines = hero.querySelectorAll<HTMLElement>('.hero-line-reveal')
    const split = SplitText.create(lines, { type: 'lines', mask: 'lines' })
    const heading = hero.querySelector('h1')

    const timeline = gsap.timeline()
    if (heading) timeline.fromTo(heading, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.65, ease: 'power3.out' })
    timeline.fromTo(split.lines, { yPercent: 110 }, { yPercent: 0, duration: 0.65, stagger: 0.12, ease: 'power3.out' }, '-=0.12')

    return () => {
      timeline.kill()
      split.revert()
    }
  }, [])

  return (
    <section
      ref={heroRef}
      id="top"
      className="flex min-h-[calc(100vh-120px)] items-center overflow-hidden bg-black text-white"
    >
      <div className="landing-hero-copy mx-auto flex w-full max-w-[1600px] min-w-0 flex-col items-center px-5 py-12 text-center sm:px-6 sm:py-16 lg:py-20 2xl:px-0">
        {/* Hero Content */}
        <p className="hero-line-reveal mb-5 text-sm uppercase tracking-wide text-[#08b5f5] sm:mb-6 sm:text-base">
          Digital project and asset management
        </p>

        {/* Font size and text-transform are inline so no site stylesheet rule can override them.
            The size scales with the screen so line 1 always fits on one line from 768px up;
            below that it wraps naturally. */}
        <h1
          className="text-balance font-medium normal-case leading-[1.15] tracking-tight"
          style={{ fontSize: 'clamp(22px, calc((100vw - 64px) / 26), 54px)', textTransform: 'none' }}
        >
          <span className="block normal-case md:whitespace-nowrap" style={{ textTransform: 'none' }}>
            One Connected Record for every <span className="text-[#08a9ed]">Project</span> and{' '}
            <span className="text-[#08a9ed]">Asset</span>
          </span>
          <span className="block normal-case md:whitespace-nowrap" style={{ textTransform: 'none' }}>
            powered by <span className="text-[#08a9ed]">Artificial Intelligence</span>
          </span>
        </h1>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/book-a-demo"
            className="rounded bg-[#08a9ed] px-4 py-2 text-sm transition hover:bg-[#0797d3]"
          >
            Book a Demo
          </Link>

          <a
            href="#eight-stages"
            className="rounded border border-white/60 px-4 py-2 text-sm transition hover:bg-white/10"
          >
            See the Lifecycle
          </a>
        </div>

        {/* Infinity Animation */}
        <div
          className="landing-hero-visual mt-12 w-full max-w-[980px] sm:mt-14"
          aria-label="Information from project to asset management"
        >
          <InfinityLoop className="block h-auto w-full" />
        </div>
      </div>
    </section>
  )
}