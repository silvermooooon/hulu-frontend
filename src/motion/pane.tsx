import { Component, createRef, type ComponentPropsWithoutRef } from 'react'
import { motionAllowed } from './preference'

type PaneProps = ComponentPropsWithoutRef<'div'> & {layout?:'full'|'side'|'split'}
type Placement = {center:number; edge?:number}

// The snapshot must precede the sibling's insertion and the chat's new line breaks.
export class SlidingPane extends Component<PaneProps> {
  private pane = createRef<HTMLDivElement>()
  private moves:Animation[] = []

  getSnapshotBeforeUpdate(previous:PaneProps) {
    if (previous.layout===this.props.layout || !previous.layout || !this.props.layout ||
        document.hidden || document.documentElement.dataset.ripple || !motionAllowed() ||
        matchMedia('(max-width:730px)').matches) return null
    const pane = this.pane.current!
    const {left,right} = pane.getBoundingClientRect()
    return {center:(left+right)/2,edge:pane.querySelector('[data-pane-edge]')?.getBoundingClientRect().right}
  }

  componentDidUpdate(previous:PaneProps,_state:unknown,before:Placement|null) {
    if (previous.layout===this.props.layout) return
    for (const move of this.moves.splice(0)) move.cancel()
    if (!before) return
    const pane = this.pane.current!
    const {left,right} = pane.getBoundingClientRect()
    const center = before.center-(left+right)/2
    const edge = pane.querySelector('[data-pane-edge]')
    const style = getComputedStyle(pane)
    const timing = {duration:parseFloat(style.getPropertyValue('--move-time')), easing:style.getPropertyValue('--settle')}
    const slide = (element:Element,x:number)=>{
      if (x) this.moves.push(element.animate(
        [{translate:x+'px 0'},{translate:'0 0'}],timing))
    }
    // The trailing control also inherits the centered pane's translation.
    if (edge && before.edge!==undefined) slide(edge,before.edge-edge.getBoundingClientRect().right-center)
    slide(pane,center)
  }

  render() {
    const {layout,...props} = this.props
    return <div {...props} ref={this.pane}/>
  }
}
