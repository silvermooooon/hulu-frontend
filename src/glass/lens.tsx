import { useId, useLayoutEffect, useRef } from 'react'
import { useAppearance } from './appearance'

// R and G describe the sampling offset along the rounded rim. Flat areas stay neutral.
function displacement(width:number, height:number, radius:number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.createImageData(width,height)
  const band = Math.min(radius, 12)
  for (let y=0; y<height; y++) {
    const dy = y + .5 - height/2
    const ny = Math.sign(dy) * Math.max(0, Math.abs(dy) + radius - height/2)
    for (let x=0; x<width; x++) {
      const dx = x + .5 - width/2
      const nx = Math.sign(dx) * Math.max(0, Math.abs(dx) + radius - width/2)
      const length = Math.sqrt(nx*nx + ny*ny)
      const t = (radius - length) / band
      const bend = t>0 && t<1 ? 127 * Math.sin(Math.PI*Math.sqrt(t)) * (1-t) / length : 0
      const offset = (y*width + x)*4
      pixels.data[offset] = 128 + nx*bend
      pixels.data[offset+1] = 128 + ny*bend
      pixels.data[offset+3] = 255
    }
  }
  ctx.putImageData(pixels,0,0)
  return canvas.toDataURL()
}

// Only Blink reliably samples a live HTML backdrop through an SVG filter.
const liveBackdrop = CSS.supports('backdrop-filter','url(#lens)') && CSS.supports('-webkit-app-region','drag')

export function Lens() {
  const glass = useAppearance().theme === 'glass'
  const id = useId()
  const image = useRef<SVGFEImageElement>(null)
  useLayoutEffect(()=>{
    if (!glass) return
    const source = image.current!
    const control = source.closest('svg')!.parentElement!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    function light(e:PointerEvent) {
      if (reduced.matches) return
      const rect = control.getBoundingClientRect()
      control.style.setProperty('--light-at', `${e.clientX-rect.left}px ${e.clientY-rect.top}px`)
    }
    const resize = new ResizeObserver(()=>{
      const width = control.offsetWidth, height = control.offsetHeight
      if (!width || !height) return
      const radius = Math.min(parseFloat(getComputedStyle(control).borderTopLeftRadius),width/2,height/2)
      source.setAttribute('href',displacement(width,height,radius))
      control.style.setProperty('--lens',`url(#${id})`)
    })
    if (liveBackdrop) resize.observe(control)
    control.addEventListener('pointermove',light)
    return ()=>{
      resize.disconnect()
      control.style.removeProperty('--lens')
      control.style.removeProperty('--light-at')
      control.removeEventListener('pointermove',light)
    }
  },[glass,id])

  if (!glass) return null
  return <svg width="0" height="0" className="lens-map" aria-hidden="true" focusable="false">
    <defs>
      <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage ref={image} width="100%" height="100%" preserveAspectRatio="none" result="bevel"/>
        <feDisplacementMap in="SourceGraphic" in2="bevel" scale="21" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
  </svg>
}
