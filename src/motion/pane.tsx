import { Component, createRef, type ComponentPropsWithoutRef } from 'react'
import { flushSync } from 'react-dom'
import { motionAllowed } from './preference'
import './pane.css'

type PaneProps = ComponentPropsWithoutRef<'div'> & {layout?:'full'|'side'|'split'}
type Placement = {center:number; left:number; right:number; edge?:number}

function canSlide() {
  return !document.hidden && !document.documentElement.dataset.ripple && motionAllowed() &&
    !matchMedia('(max-width:730px)').matches
}

// Only the disappearing panel is captured. Callers release resources before changing the view.
export function exitPane(hide:()=>void) {
  if (!canSlide() || !document.startViewTransition ||
      !CSS.supports('selector(:active-view-transition-type(pane-exit))')) return hide()
  const transition = document.startViewTransition({types:['pane-exit'],update:()=>flushSync(hide)})
  const interrupt = ()=>transition.skipTransition()
  transition.ready.catch(interrupt)
  document.addEventListener('pointerdown',interrupt,true)
  document.addEventListener('keydown',interrupt,true)
  transition.finished.then(()=>{
    document.removeEventListener('pointerdown',interrupt,true)
    document.removeEventListener('keydown',interrupt,true)
  })
}

// The snapshot must precede the sibling's insertion and the chat's new line breaks.
export class SlidingPane extends Component<PaneProps> {
  private pane = createRef<HTMLDivElement>()
  private moves:Animation[] = []
  private crop?:{slide:Animation; start:number; end:number}

  getSnapshotBeforeUpdate(previous:PaneProps) {
    if (previous.layout===this.props.layout || !previous.layout || !this.props.layout || !canSlide()) return null
    const pane = this.pane.current!
    const {left,right} = pane.getBoundingClientRect()
    // A reversal starts at the visible crop, not the box hidden outside it.
    const remain = 1-(this.crop?.slide.effect?.getComputedTiming().progress ?? 1)
    return {
      left:left+remain*(this.crop?.start??0),right:right-remain*(this.crop?.end??0),
      center:(left+right)/2,edge:pane.querySelector('[data-pane-edge]')?.getBoundingClientRect().right,
    }
  }

  componentDidUpdate(previous:PaneProps,_state:unknown,before:Placement|null) {
    if (previous.layout===this.props.layout) return
    const pane = this.pane.current!
    for (const move of this.moves.splice(0)) move.cancel()
    this.crop = undefined
    pane.style.removeProperty('--pane-pad')
    if (!before) return
    const {left,right} = pane.getBoundingClientRect()
    const center = before.center-(left+right)/2
    const edge = pane.querySelector('[data-pane-edge]')
    const style = getComputedStyle(pane)
    const timing = {duration:parseFloat(style.getPropertyValue('--move-time')), easing:style.getPropertyValue('--settle')}
    const slide = (element:Element,x:number,start:number,end=0)=>element.animate([
      {translate:x+'px 0',clipPath:`inset(0 ${end}px 0 ${start}px)`},
      {translate:'0 0',clipPath:'inset(0)'},
    ],timing)
    // The trailing control also inherits the centered pane's translation.
    if (edge && before.edge!==undefined) {
      const x = before.edge-edge.getBoundingClientRect().right-center
      this.moves.push(edge.animate([{translate:x+'px 0'},{translate:'0 0'}],timing))
    }
    // Reveal the returning list and chat at a shared boundary, including across the 1160px breakpoint.
    const list = pane.parentElement!.querySelector('.thread-list')
    const restore = Math.max(0,left-before.left)
    if (list && restore) this.moves.push(slide(list,-restore,restore))
    const start = -restore-center, end = right+center-before.right
    const slideChat = slide(pane,center,start,end)
    this.crop = {slide:slideChat,start,end}
    const pad = Math.max(0,-start,-end)
    if (pad) {
      pane.style.setProperty('--pane-pad',pad+'px')
      slideChat.onfinish = ()=>pane.style.removeProperty('--pane-pad')
    }
    this.moves.push(slideChat)
  }

  render() {
    const {layout,...props} = this.props
    return <div {...props} ref={this.pane}/>
  }
}
