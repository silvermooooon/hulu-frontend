import { createContext, useContext, type ComponentPropsWithoutRef } from 'react'

export type PlayTransition = (origin:{x:number; y:number}, commit:()=>void, replaceContent:boolean)=>void
type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>,'onClick'|'onPointerDown'> & {
  onClick?:()=>void
  transition?:boolean
  replaceContent?:boolean
}

export const TransitionContext = createContext<PlayTransition | null>(null)

export function TransitionButton({onClick,transition=true,replaceContent=false,...props}:ButtonProps) {
  const play = useContext(TransitionContext)
  if (!play || !onClick || !transition) return <button type="button" {...props} onClick={onClick}/>

  return <button type="button" {...props} data-transition-trigger=""
    onPointerDown={event=>{
      const button = event.currentTarget
      const rect = button.getBoundingClientRect()
      button.style.setProperty('--press-x',event.clientX-rect.left+'px')
      button.style.setProperty('--press-y',event.clientY-rect.top+'px')
    }}
    onClick={event=>{
      const rect = event.currentTarget.getBoundingClientRect()
      const x = event.detail ? event.clientX : rect.left+rect.width/2
      const y = event.detail ? event.clientY : rect.top+rect.height/2
      play({x,y},onClick,replaceContent)
    }}
  />
}
