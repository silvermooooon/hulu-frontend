import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyEvent } from 'react'
import { Avatar } from '../agent/avatar'
import { statusLabels, type Agent } from '../agent/model'
import type { Thread } from '../chat/model'
import { useSession } from '../data/session'
import { Lens } from '../glass/lens'
import { RoomStack } from '../rooms/identity'
import { counts, hasAgent } from '../rooms/model'
import { Icon } from '../ui'
import { WorkModeSwitch, type WorkMode, type WorkPanel } from './workMode'
import './workHeader.css'

type HeaderProps = {
  agent:Agent
  thread?:Thread
  needsApproval:boolean
  panel?:WorkPanel
  togglePanel:(next:WorkPanel)=>void
  drawer:boolean
  showThreads:()=>void
  mode:WorkMode
  unread:boolean
  select:(next:WorkMode)=>void
  resume?:()=>void
}

export function WorkHeader({agent,thread,needsApproval,panel,togglePanel,drawer,showThreads,mode,unread,select,resume}:HeaderProps) {
  const {directory} = useSession()
  const room = thread?.room
  const joined = room && hasAgent(room.members,directory.selfId)
  const status = room ? (joined?'已加入群聊':'未加入群聊') : statusLabels[agent.status]
  const approval = !!thread && needsApproval
  const [menu,setMenu] = useState<'hover'|'mouse'|'open'>()
  const open = menu==='open' || menu==='mouse'
  const anchor = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(()=>{
    if (!menu) return
    const timer = menu==='hover' ? window.setTimeout(()=>setMenu('mouse'),90) : undefined
    function outside(e:Event) {
      // Chromium can retarget a click to the root while the snapshot still shows the menu.
      if (e instanceof PointerEvent && e.target===document.documentElement && document.documentElement.dataset.ripple) {
        const menuBox = anchor.current?.querySelector('.mode-path')?.getBoundingClientRect()
        if (menuBox && e.clientX>=menuBox.left && e.clientX<=menuBox.right
          && e.clientY>=menuBox.top && e.clientY<=menuBox.bottom) return
      }
      if (!anchor.current?.contains(e.target as Node)) setMenu(undefined)
    }
    function escape(e:KeyboardEvent) {
      if (e.key!=='Escape') return
      e.preventDefault()
      e.stopPropagation()
      if (anchor.current?.contains(document.activeElement)) trigger.current?.focus({preventScroll:true})
      setMenu(undefined)
    }
    document.addEventListener('pointerdown',outside,true)
    document.addEventListener('focusin',outside)
    document.addEventListener('keydown',escape,true)
    return ()=>{
      window.clearTimeout(timer)
      document.removeEventListener('pointerdown',outside,true)
      document.removeEventListener('focusin',outside)
      document.removeEventListener('keydown',escape,true)
    }
  },[menu])

  function keyboard(e:ReactKeyEvent) {
    if (!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)) return
    e.preventDefault()
    setMenu('open')
    requestAnimationFrame(()=>{
      const options = anchor.current?.querySelectorAll<HTMLButtonElement>('.work-mode button')
      if (!options) return
      let index = e.key==='ArrowRight' || e.key==='ArrowUp' ? 1 : 0
      if (e.key==='ArrowUp' || e.key==='ArrowDown') {
        if (document.activeElement===options[0]) index = 1
        if (document.activeElement===options[1]) index = 0
      }
      options[index]?.focus({preventScroll:true})
    })
  }

  function choose(next:WorkMode) {
    if (anchor.current?.contains(document.activeElement)) trigger.current?.focus({preventScroll:true})
    if (menu!=='mouse') setMenu(undefined)
    if (next===mode) resume?.()
    else select(next)
  }

  return <header className="work-header">
    {thread && <button className="list-trigger" aria-label="聊天列表" aria-expanded={drawer} onClick={showThreads}>
      <Icon name="list" size={19}/><span>聊天</span>
    </button>}
    <div className="agent-anchor" ref={anchor} onKeyDown={keyboard}
      onPointerEnter={e=>{if (e.pointerType==='mouse' && !e.buttons && !menu) setMenu('hover')}}
      onPointerLeave={e=>{
        if (e.pointerType==='mouse' && !e.currentTarget.querySelector('.work-mode:focus-within')) setMenu(undefined)
      }}>
      <button className="agent-trigger" ref={trigger} aria-expanded={panel==='agent'} data-transition-trigger=""
        aria-label={'打开 '+agent.name+' 的 Agent 面板'} aria-keyshortcuts="ArrowLeft ArrowRight ArrowDown ArrowUp"
        aria-description={(approval?'需要批准':status)+'。按左右方向键选择工作模式。'}
        onPointerDown={()=>setMenu(undefined)}
        onClick={()=>{setMenu(undefined);togglePanel('agent')}}>
        <Avatar status={agent.status} size={54}/>
        <span>{agent.name}
          {approval && <small className="approval-label">需要批准</small>}
        </span>
      </button>
      <button className="mode-disclosure" aria-label="选择工作模式" aria-expanded={open}
        onClick={()=>setMenu(open?undefined:'open')}><Icon name="chevronDown" size={16}/></button>
      <div className="mode-path" data-active={!!menu}
        onPointerEnter={()=>{if (menu==='hover') setMenu('mouse')}}>
        <div className="mode-bridge" inert={!open}>
          <WorkModeSwitch mode={mode} unread={unread} select={choose}/>
        </div>
      </div>
    </div>
    {thread && room && <button className="room-trigger" onClick={()=>togglePanel('room')} aria-expanded={panel==='room'}
      aria-label={(panel==='room'?'收起详情 · ':'')+thread.title+' · '+counts(room.members)+' · Room 详情'}
      title={panel==='room'?'收起 Room 详情':thread.title+' · Room 详情'}>
      {panel==='room' ? <>
        <span>收起详情</span>
        <Icon name="chevronRight" size={16}/>
      </> : <>
        <RoomStack members={room.members}/>
        <span><strong>{thread.title}</strong><small>{counts(room.members)}</small></span>
        <Icon name="chevronDown" size={15}/>
      </>}
      <Lens/>
    </button>}
  </header>
}
