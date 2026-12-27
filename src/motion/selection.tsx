import { useCallback, useRef } from 'react'
import { motionAllowed } from './preference'

// Equal-width segments share a single indicator. CSS can retarget it mid-flight.
export function SegmentMark({index,count}:{index:number; count:number}) {
  return <span className="segment-track" aria-hidden="true">
    <i style={{width:100/count+'%',transform:'translateX('+index*100+'%)'}}/>
  </span>
}

// Rail and work tabs have variable gaps, orientations and widths. Measure only on selection.
export function useSelectionMark() {
  const previous = useRef<HTMLElement>(null)
  const place = useCallback((mark:HTMLSpanElement|null)=>{
    if (!mark) return
    const from = previous.current
    const to = mark.parentElement!
    previous.current = to
    if (!from?.isConnected || from===to || !motionAllowed()) return
    const a = from.getBoundingClientRect()
    const b = to.getBoundingClientRect()
    if (!a.width || !b.width) return
    mark.style.setProperty('--from-x', (a.left-b.left+(a.width-b.width)/2)+'px')
    mark.style.setProperty('--from-y', (a.top-b.top+(a.height-b.height)/2)+'px')
    mark.style.setProperty('--from-width',String(a.width/b.width))
    mark.dataset.travel = ''
  },[])
  return <span ref={place} className="selection-mark" aria-hidden="true"
    onAnimationEnd={event=>delete event.currentTarget.dataset.travel}/>
}
