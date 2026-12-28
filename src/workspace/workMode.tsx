import { useLayoutEffect, useRef } from 'react'
import { syncThemeColor } from '../glass/appearance'
import { TransitionButton } from '../glass/transitionButton'
import type { Thread } from '../chat/model'
import { Icon } from '../ui'
import './workMode.css'

export const modeNames = {personal:'Personal workspace',team:'Team workspace'}
export const modeLabels = {personal:'Personal',team:'Team'}
export type WorkMode = keyof typeof modeNames
export type WorkPanel = 'agent' | 'room'
export type DetailTarget = {messageId:string; fileId?:string; browser?:boolean}
type Place = {id:string; opened?:DetailTarget; expanded:boolean}

// Keep only view coordinates. The session still owns every message, draft and Room.
export function useWorkMode(mode:WorkMode, color:string, {id,opened,expanded}:Place) {
  const last = useRef<Partial<Record<WorkMode,Place>>>({})
  useLayoutEffect(()=>{
    last.current[mode] = {id,opened,expanded}
  },[mode,id,opened,expanded])

  useLayoutEffect(()=>{
    document.documentElement.dataset.prefColor = color
  },[color])

  useLayoutEffect(()=>{
    document.documentElement.dataset.workMode = mode
    document.title = mode==='team'?'Hulu · Team workspace':'Hulu · Personal workspace'
    syncThemeColor()
  },[mode])

  useLayoutEffect(()=>()=>{
    delete document.documentElement.dataset.workMode
    delete document.documentElement.dataset.prefColor
    document.title = 'Hulu · Personal workspace'
    syncThemeColor()
  },[])

  return (target:WorkMode,threads:Thread[],main:Thread):Place|undefined=>{
    const place = last.current[target]
    if (place && threads.some(t=>t.id===place.id && !t.archived)) return place
    const next = target==='personal' ? main : threads.find(t=>t.room && !t.archived)
    return next && {id:next.id,expanded:false}
  }
}

export function WorkModeSwitch({mode,unread,select}:{
  mode:WorkMode
  unread:boolean
  select:(next:WorkMode)=>void
}) {
  return <div className="work-mode" role="group" aria-label="Workspace mode">
    {(['personal','team'] as const).map(key=>{
      const team = key==='team'
      const active = key===mode
      return <TransitionButton key={key} aria-pressed={active} data-mode={key}
        aria-description={team && unread?'Unread room messages':undefined}
        transition={!active} onClick={()=>select(key)}>
        <Icon name={active?'check':team?'room':'person'} size={18}/>
        {modeLabels[key]}
        {team && unread && <i className="mode-unread" aria-hidden="true"/>}
      </TransitionButton>
    })}
  </div>
}
