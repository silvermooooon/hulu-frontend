import { useLayoutEffect, useRef } from 'react'
import { syncThemeColor } from '../glass/appearance'
import { TransitionButton } from '../glass/transitionButton'
import type { Thread } from '../chat/model'
import { Icon } from '../ui'
import './workMode.css'

export const modeNames = {personal:'个人工作',team:'团队协作'}
export type WorkMode = keyof typeof modeNames
export type WorkPanel = 'agent' | 'room'
type Place = {id:string; opened?:string; panel?:WorkPanel; expanded:boolean}

// Keep only view coordinates. The session still owns every message, draft and Room.
export function useWorkMode(mode:WorkMode, color:string, {id,opened,panel,expanded}:Place) {
  const last = useRef<Partial<Record<WorkMode,Place>>>({})
  useLayoutEffect(()=>{
    last.current[mode] = {id,opened,panel,expanded}
  },[mode,id,opened,panel,expanded])

  useLayoutEffect(()=>{
    document.documentElement.dataset.prefColor = color
  },[color])

  useLayoutEffect(()=>{
    document.documentElement.dataset.workMode = mode
    document.title = mode==='team'?'Hulu · 团队协作':'Hulu · 个人工作区'
    syncThemeColor()
  },[mode])

  useLayoutEffect(()=>()=>{
    delete document.documentElement.dataset.workMode
    delete document.documentElement.dataset.prefColor
    document.title = 'Hulu · 个人工作区'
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
  return <div className="work-mode" role="group" aria-label="工作模式">
    {(['personal','team'] as const).map(key=>{
      const team = key==='team'
      const active = key===mode
      return <TransitionButton key={key} aria-pressed={active} data-mode={key}
        aria-description={team && unread?'有未读 Room 消息':undefined}
        transition={!active} replaceContent onClick={()=>select(key)}>
        <Icon name={active?'check':team?'room':'person'} size={18}/>
        {modeNames[key]}
        {team && unread && <i className="mode-unread" aria-hidden="true"/>}
      </TransitionButton>
    })}
  </div>
}
