import { Component, createRef, type ComponentPropsWithoutRef } from 'react'
import { flushSync } from 'react-dom'
import { motionAllowed } from './preference'
import './pane.css'

type PaneProps = ComponentPropsWithoutRef<'div'> & {layout?:'full'|'side'|'split'}
type Placement = {left:number; width:number; right:number}

function placement(pane:HTMLElement):Placement {
  const area = pane.parentElement!.getBoundingClientRect()
  const {left,width,right} = pane.getBoundingClientRect()
  return {left:left-area.left,width,right:area.right-right}
}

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

  getSnapshotBeforeUpdate(previous:PaneProps) {
    if (previous.layout===this.props.layout || !previous.layout || !this.props.layout || !canSlide()) return null
    return placement(this.pane.current!)
  }

  componentDidUpdate(previous:PaneProps,_state:unknown,before:Placement|null) {
    if (previous.layout===this.props.layout && previous.style?.width===this.props.style?.width) return
    this.finish()
    if (!before) return
    const pane = this.pane.current!
    const area = pane.parentElement!
    const after = placement(pane)
    const style = getComputedStyle(pane)
    const timing:KeyframeAnimationOptions = {
      duration:parseFloat(style.getPropertyValue('--move-time')), easing:style.getPropertyValue('--settle'), fill:'both',
    }
    // Preserve the full width of the sliding sidebars. Only the chat reflows between them.
    area.dataset.arranging = before.left!==after.left ? 'list' : ''
    if (after.right) area.style.setProperty('--detail-width',after.right+'px')
    const list = area.querySelector('.thread-list')
    if (list && before.left!==after.left) {
      const width = list.getBoundingClientRect().width
      this.moves.push(list.animate({marginLeft:[before.left-width+'px',after.left-width+'px']},timing))
    }
    const widths = [before.width+'px',after.width+'px']
    const resize = pane.animate({minWidth:widths,maxWidth:widths},timing)
    this.moves.push(resize)
    resize.onfinish = this.finish
    window.addEventListener('resize',this.finish)
  }

  componentWillUnmount() {
    this.finish()
  }

  private finish = ()=>{
    if (!this.moves.length) return
    window.removeEventListener('resize',this.finish)
    for (const move of this.moves.splice(0)) {
      move.onfinish = null
      move.cancel()
    }
    const area = this.pane.current!.parentElement!
    delete area.dataset.arranging
    area.style.removeProperty('--detail-width')
  }

  render() {
    const {layout,...props} = this.props
    return <div {...props} ref={this.pane}/>
  }
}
