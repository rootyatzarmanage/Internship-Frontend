import { useEffect, useRef, useState } from 'react'
import Construction from '../components/animations/PlatformMap'

export default function Viewer() {
  const [fullscreen, setFullscreen] = useState(false)
  const [modelLoaded, setModelLoaded] = useState(false)
  const modelContainerRef = useRef<HTMLDivElement>(null)
  const modelViewerRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const container = modelContainerRef.current
    if (!container) return

    const modelViewer = document.createElement('model-viewer')
    modelViewer.setAttribute('src', '/model/house.glb')
    modelViewer.setAttribute('alt', 'Interactive 3D model of a house')
    modelViewer.setAttribute('camera-controls', '')
    modelViewer.setAttribute('touch-action', 'pan-y')
    modelViewer.setAttribute('shadow-intensity', '0.8')
    modelViewer.setAttribute('camera-orbit', '45deg 65deg 105%')
    modelViewer.setAttribute('loading', 'eager')
    modelViewer.style.width = '100%'
    modelViewer.style.height = '100%'
    modelViewer.style.display = 'block'
    modelViewer.addEventListener('load', () => setModelLoaded(true))
    modelViewer.addEventListener('error', () => setModelLoaded(false))
    modelViewerRef.current = modelViewer
    container.appendChild(modelViewer)

    return () => {
      modelViewer.remove()
      modelViewerRef.current = null
    }
  }, [])

  return (
    <section id="how-it-works" className="bg-[#171717] px-5 py-20 text-white sm:px-8 lg:px-12 lg:py-24 2xl:px-0">
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="mb-8 text-base uppercase tracking-wide text-[#08b5f5]">Explore the Ecosystem</p>
        <h2 className="landing-card-heading max-w-full leading-[1.12] tracking-[-0.02em]">
          One Platform.<br className="hidden sm:block" /> <span className="text-[#08a9ed]">Multiple Possibilities</span>.
        </h2>
        <p className="mt-6 max-w-[780px] text-lg leading-7 text-white/85 sm:mt-8 sm:text-xl">
          Explore the applications that bring your workspace together, each designed to make managing, tracking and working smarter easier. </p>
        <Construction />
        
      </div>
    </section>
  )
}


