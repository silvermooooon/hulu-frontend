import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { motionAllowed } from '../motion/preference'
import { TransitionContext, type PlayTransition } from './transitionButton'
import { prepareWater } from './waterCanvas'
import './ripple.css'

const duration = 1200
const settleAt = .84
const replaceAt = .16

export function RippleLayer({children}:{children:ReactNode}) {
  const active = useRef<ViewTransition | null>(null)
  const map = useRef<SVGFEImageElement>(null)
  const surface = useRef<HTMLCanvasElement>(null)
  const mask = useRef<SVGImageElement>(null)
  const lens = useRef<SVGFEDisplacementMapElement>(null)

  useLayoutEffect(()=>()=>active.current?.skipTransition(),[])

  const play:PlayTransition = (origin,commit,replaceContent)=>{
    active.current?.skipTransition()
    if (!document.startViewTransition || !motionAllowed()) {
      commit()
      return
    }

    const water = prepareWater(origin,{
      surface:surface.current!, map:map.current!, mask:mask.current!, lens:lens.current!,
    })
    const root = document.documentElement
    water.paint(0)
    root.dataset.ripple = 'preparing'
    if (replaceContent) root.dataset.rippleContent = 'old'
    else delete root.dataset.rippleContent
    const transition = document.startViewTransition(()=>{
      root.dataset.ripple = 'moving'
      flushSync(commit)
    })
    active.current = transition
    animateRipple(transition,water)
    transition.finished.then(()=>{
      if (active.current!==transition) return
      active.current = null
      delete root.dataset.ripple
      delete root.dataset.rippleContent
    })
  }

  return <TransitionContext.Provider value={play}>
    {children}
    <canvas ref={surface} className="lake-surface" aria-hidden="true"/>
    <svg width="0" height="0" aria-hidden="true" style={{position:'fixed',pointerEvents:'none'}}>
      <defs>
        <mask id="theme-wash" style={{maskType:'alpha'}}>
          <image ref={mask} preserveAspectRatio="none"/>
        </mask>
        <filter id="theme-ripple" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feImage ref={map} preserveAspectRatio="none" result="field"/>
          <feDisplacementMap ref={lens} in="SourceGraphic" in2="field" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
    </svg>
  </TransitionContext.Provider>
}

function animateRipple(transition:ViewTransition,water:ReturnType<typeof prepareWater>) {
  const root = document.documentElement
  let animation:Animation
  let content:Animation | undefined
  let frame = 0
  let previous = 0

  transition.ready.then(()=>{
    root.addEventListener('click',interrupt)
    // The mask handles the reveal. Keep both snapshots opaque and use the browser's timeline.
    animation = root.animate({opacity:[1,1]},{
      duration,fill:'both',pseudoElement:'::view-transition-new(root)',
    })
    if (root.dataset.rippleContent) {
      content = root.animate({opacity:[1,.68,1]},{
        duration:duration*replaceAt*2,pseudoElement:'::view-transition-group(ripple-content)',
      })
    }
    update()
  }).catch(()=>transition.skipTransition())

  transition.finished.then(()=>{
    root.removeEventListener('click',interrupt)
    cancelAnimationFrame(frame)
    animation?.cancel()
    content?.cancel()
  })

  function update() {
    if (root.dataset.reduceMotion==='true') return transition.skipTransition()
    // A native dialog lives outside the captured foreground and must appear above it.
    if (content && document.activeElement?.closest('dialog[open]')) return transition.skipTransition()
    const progress = animation.effect!.getComputedTiming().progress ?? 1
    if (progress!==previous) water.paint(progress)
    if (previous<replaceAt && progress>=replaceAt && content) root.dataset.rippleContent = 'new'
    if (previous<settleAt && progress>=settleAt) root.dataset.ripple = 'settling'
    previous = progress
    if (progress<1) frame = requestAnimationFrame(update)
  }

  // During a snapshot Chromium can target the root. Replay only an opted-in control under the pointer.
  function interrupt(event:MouseEvent) {
    if (event.target!==root || !event.detail) return
    // Sample before skipping. The same point may still show the previous workspace.
    const revealed = content ? root.dataset.rippleContent==='new' : water.revealed(event.clientX,event.clientY)
    transition.skipTransition()
    transition.finished.then(()=>{
      const hit = document.elementFromPoint(event.clientX,event.clientY)
      const control = hit?.closest('button')
      if (!control || control.disabled) return
      if (!control.hasAttribute('data-transition-trigger') && !(revealed && control.dataset.transitionReplay==='revealed')) return
      control.focus({preventScroll:true})
      control.dispatchEvent(new MouseEvent('click',event))
    })
  }
}
