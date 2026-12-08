'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

const audiences = [
  {
    title: 'Owners & developers',
    description: 'Visibility across projects, costs, decisions and the asset record.',
    icon: 'M4 42H44M9 42V8H27V42M27 20H39V42M14 15H16M21 15H22M14 23H16M21 23H22M14 31H16M21 31H22M32 27H34M32 34H34',
  },
  {
    title: 'Architects & consultants',
    description: 'Shared information, coordinated models and traceable decisions.',
    icon: 'M20 10a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M24 6V3M22 13.5L11 43M26 13.5L37 43M15 31Q24 37 33 31',
  },
  {
    title: 'Builders & PM teams',
    description: 'Current information, procurement, progress and project records.',
    icon: 'M9 33V29a15 15 0 0 1 30 0V33M4 33H44V39H4ZM20 15V26M28 15V26M20 15V12H28V15',
  },
  {
    title: 'Suppliers',
    description: 'Submit structured product information that stays with the asset.',
    icon: 'M3 11H28V34H3ZM28 19H37L45 28V34H28M8 37a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M32 37a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
  },
  {
    title: 'Facility & asset teams',
    description: 'Start operations with equipment, manuals, warranties and records connected.',
    icon: 'M32 5a11 11 0 0 0-11 15L7 34a4.5 4.5 0 0 0 7 7L28 27a11 11 0 0 0 15-13L36 21L29 19L27 12L34 5Z',
  },
  {
    title: 'Government & investors',
    description: 'Better visibility into progress, decisions and project information.',
    icon: 'M4 17L24 5L44 17ZM10 22V36M19 22V36M29 22V36M38 22V36M7 38H41M4 43H44',
  },
]

// Desktop folder is drawn on a fixed 1200x740 stage and scaled to fit.
// Below STACK_BREAKPOINT the scaled text would get too small, so we switch to a stacked layout.
const STAGE_W = 1200
const STAGE_H = 740
const STACK_BREAKPOINT = 1024

function SheetIcon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="h-12 w-12 shrink-0 fill-none stroke-[#08b5f5] [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:2]"
    >
      <path d={path} />
    </svg>
  )
}

function CoverLabel() {
  return (
    <b className="block text-[28px] font-semibold sm:text-[40px]">
      Asset <span className="text-[#08a9ed]">Record</span>
    </b>
  )
}

function AssetRecordFolder() {
  // One wrapper element that always stays mounted, so both observers stay attached
  // no matter which layout (desktop / stacked) is showing.
  const wrapRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [width, setWidth] = useState(0) // 0 = not measured yet

  const measured = width > 0
  const stacked = measured && width < STACK_BREAKPOINT
  const scale = Math.min(1, width / STAGE_W)

  const stackedRef = useRef(stacked)
  stackedRef.current = stacked

  // Measure available width
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const measure = () => setWidth(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Open when scrolled into view
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        const rootH = entry.rootBounds?.height ?? window.innerHeight
        const mostlyVisible =
          entry.intersectionRatio >= 0.4 || entry.intersectionRect.height >= rootH * 0.6
        if (mostlyVisible) {
          setOpen(true)
        } else if (entry.intersectionRatio === 0 && !stackedRef.current) {
          // Desktop only: fixed height, so closing off-screen causes no layout jump
          setOpen(false)
        }
      },
      { threshold: Array.from({ length: 11 }, (_, i) => i / 10) }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const toggle = () => setOpen((v) => !v)

  return (
    <div ref={wrapRef} className="mx-auto w-full" style={{ maxWidth: STAGE_W }}>
      <style>{css}</style>

      {!measured && <div style={{ minHeight: 120 }} />}

      {/* ---------- Folder (tablet / mobile): same folder, fluid width ---------- */}
      {stacked && (
        <div className={`sf-m relative pt-[38px] ${open ? 'sf-m-open' : ''}`}>
          {/* back panel */}
          <div className="relative mx-2 rounded-b-[14px] rounded-tr-[14px] border border-[#525252] bg-[#121212]">
            <div
              className={`grid transition-[grid-template-rows] duration-700 ease-in-out motion-reduce:transition-none ${
                open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              }`}
            >
              <div
                className="min-h-0 overflow-hidden"
                aria-hidden={!open}
                style={{
                  visibility: open ? 'visible' : 'hidden',
                  transition: `visibility 0s linear ${open ? '0s' : '0.7s'}`,
                }}
              >
                <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
                  {audiences.map((a, i) => (
                    <article
                      key={a.title}
                      className="flex items-center gap-4 rounded-lg border-[1.5px] border-[#525252] bg-[#0a0a0a] p-4 shadow-[0_6px_18px_rgba(0,0,0,0.4)] motion-reduce:transition-none"
                      style={{
                        transform: open ? 'none' : `translateY(56px) rotate(${(i - 2.5) * 1.2}deg)`,
                        opacity: open ? 1 : 0,
                        transition: 'transform .7s ease, opacity .5s ease',
                        transitionDelay: open ? `${i * 0.06}s` : '0s',
                      }}
                    >
                      <SheetIcon path={a.icon} />
                      <div className="min-w-0">
                        <h3 className="text-[17px] font-semibold leading-tight">{a.title}</h3>
                        <p className="mt-2 text-sm leading-[1.5] text-white/90">{a.description}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
            {/* room for the cover at the bottom of the folder */}
            <div className={`transition-[height] duration-700 ease-in-out motion-reduce:transition-none ${open ? 'h-[84px]' : 'h-[130px]'}`} />
          </div>

          {/* tab (drawn over the panel's top edge so it reads as one piece) */}
          <div className="absolute left-2 top-0 z-[1] h-[40px] w-[44%] max-w-[220px] rounded-t-[14px] border border-b-0 border-[#525252] bg-[#121212]" />

          {/* cover */}
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            aria-label="Asset record folder"
            className="sf-m-cover absolute bottom-0 left-0 right-0 z-[2] flex h-[130px] cursor-pointer items-center justify-center rounded-[14px] border border-[#525252] bg-[#181818] px-4 text-center text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#08b5f5]"
          >
            <CoverLabel />
          </button>
        </div>
      )}

      {/* ---------- Desktop folder ---------- */}
      {measured && !stacked && (
        <div style={{ height: STAGE_H * scale }}>
          <div
            className={`sf-root relative ${open ? 'sf-open' : ''}`}
            style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, transformOrigin: '0 0' }}
          >
            {/* folder back + tab */}
            <div
              className="absolute border border-b-0 border-[#525252] bg-[#121212]"
              style={{ left: 150, top: 318, width: 280, height: 44, borderRadius: '14px 14px 0 0' }}
            />
            <div
              className="absolute border border-[#525252] bg-[#121212]"
              style={{ left: 150, top: 360, width: 900, height: 360, borderRadius: '0 14px 14px 14px' }}
            />

            {/* sheets */}
            {audiences.map((a, i) => (
              <article
                key={a.title}
                className="sf-sheet absolute flex items-center gap-[18px] rounded-lg border-[1.5px] border-[#525252] bg-[#0a0a0a] p-5"
                style={
                  {
                    width: 370,
                    height: 190,
                    '--cx': `${380 + i * 14}px`,
                    '--cy': `${420 + i * 6}px`,
                    '--r': `${i - 2.5}deg`,
                    '--ox': `${15 + (i % 3) * 400}px`,
                    '--oy': `${i < 3 ? 30 : 235}px`,
                    transitionDelay: `${i * 0.06}s`,
                  } as CSSProperties
                }
              >
                <SheetIcon path={a.icon} />
                <div>
                  <h3 className="text-[19px] font-semibold leading-tight">{a.title}</h3>
                  <p className="mt-2 text-[15px] leading-[1.5] text-white/90">{a.description}</p>
                </div>
              </article>
            ))}

            {/* cover */}
            <button
              type="button"
              onClick={toggle}
              aria-expanded={open}
              aria-label="Asset record folder"
              className="sf-cover absolute cursor-pointer rounded-[14px] border border-[#525252] bg-[#181818] text-center text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#08b5f5]"
              style={{ left: 130, top: 390, width: 940, height: 340 }}
            >
              <CoverLabel />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const css = `
.sf-sheet{
  left:var(--cx);top:var(--cy);transform:rotate(var(--r));
  box-shadow:0 6px 18px rgba(0,0,0,.4);
  transition:left .7s ease,top .7s ease,transform .7s ease;
}
.sf-open .sf-sheet{left:var(--ox);top:var(--oy);transform:rotate(0deg)}
.sf-cover{
  box-shadow:0 -8px 24px rgba(0,0,0,.45);
  transform-origin:50% 100%;
  transform:perspective(1400px) rotateX(0deg);
  transition:transform .7s ease;
}
.sf-open .sf-cover{transform:perspective(1400px) rotateX(-55deg)}
.sf-m-cover{
  box-shadow:0 -8px 24px rgba(0,0,0,.45);
  transform-origin:50% 100%;
  transform:perspective(900px) rotateX(0deg);
  transition:transform .7s ease;
}
.sf-m-open .sf-m-cover{transform:perspective(900px) rotateX(-55deg)}
@media (prefers-reduced-motion:reduce){
  .sf-sheet,.sf-cover,.sf-m-cover{transition:none}
}
`

export default function Stakeholders() {
  return (
    <section id="stakeholders" className="bg-[#0a0a0a] px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="mb-8 text-base uppercase tracking-wide text-[#08b5f5]">Built for the built environment</p>
        <h2 className="landing-card-heading max-w-[1000px] leading-[1.08] tracking-[-0.025]">
          Everyone Works From <br className="hidden sm:block" />The Same <span className="text-[#08a9ed]">Records</span>.
        </h2>
        <p className="mt-8 max-w-[900px] text-xl leading-[1.65] text-white/90">
          Give each stakeholder the information they need without losing the connection to the wider asset lifecycle.
        </p>

        <div className="mt-14">
          <AssetRecordFolder />
        </div>
      </div>
    </section>
  )
}