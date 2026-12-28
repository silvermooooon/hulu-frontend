import { useLayoutEffect, useState, type RefObject } from 'react'
import type { PageKey } from './local'
import type { PointerPosition } from './pointer'

type Step = [at:number, target:string, click?:boolean]
const steps:Partial<Record<PageKey,Step[]>> = {
  example:[
    [0,'address',true], [2300,'reload',true], [4400,'intro'],
    [7000,'learn'], [9600,'address',true], [12300,'intro'],
  ],
  rooms:[
    [0,'address'], [1700,'date',true], [4400,'slot',true],
    [7300,'room'], [9400,'slot'], [11700,'room',true],
  ],
}

export function useLocalPointer(canvas:RefObject<HTMLElement|null>, page:PageKey, startedAt?:number) {
  const [point,setPoint] = useState<PointerPosition>()
  useLayoutEffect(()=>{
    const root = canvas.current
    const plan = steps[page]
    if (!root || !plan || startedAt===undefined) return

    // Time belongs to the task. Reopening the pane should not replay earlier clicks.
    let timer:number
    const update = ()=>{
      const elapsed = Date.now()-startedAt
      const next = plan.findIndex(([at])=>at>elapsed)
      const [at,name,click] = plan[next<0?plan.length-1:next-1]
      const press = at+650
      const release = press+360
      const pressed = !!click && elapsed>=press && elapsed<release
      const target = root.querySelector<HTMLElement>('[data-agent-target="'+name+'"]')
      if (target) {
        target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
        const bounds = root.getBoundingClientRect()
        const rect = target.getBoundingClientRect()
        setPoint({x:rect.left-bounds.left+rect.width/2,y:rect.top-bounds.top+rect.height/2,pressed})
      } else setPoint(undefined)

      clearTimeout(timer)
      const wake = click && elapsed<press ? press : pressed ? release : plan[next]?.[0]
      if (wake!==undefined) timer = window.setTimeout(update,wake-elapsed)
    }
    const resize = new ResizeObserver(update)
    resize.observe(root)
    update()
    return ()=>{
      resize.disconnect()
      clearTimeout(timer)
    }
  },[canvas,page,startedAt])
  return startedAt===undefined ? undefined : point
}
