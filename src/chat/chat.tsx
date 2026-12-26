import { useLayoutEffect, useRef, useState } from 'react'
import { Avatar, statusLabels, type Agent } from '../agent/avatar'
import { Composer } from './composer'
import { MessageRow } from './messages'
import type { Conversations, Draft } from './conversations'
import { Icon } from '../ui'
import './chat.css'
import { Lens } from '../glass/lens'
import { counts, speaker } from '../rooms/model'
import { Face, RoomStack } from '../rooms/identity'
import type { useWork } from '../work/work'

type ChatProps = {
  agent: Agent
  work: ReturnType<typeof useWork>
  conversations: Conversations
  enterToSend: boolean
  panelVisible: boolean
  split: boolean
  backToMain?: ()=>void
  showPanel: ()=>void
  showThreads: ()=>void
  toast: (text:string)=>void
  openDetail: (id:string)=>void
  remove: (id:string)=>void
}

export function Chat({agent,conversations,enterToSend,panelVisible,split,backToMain,showPanel,showThreads,toast,openDetail,remove,work}:ChatProps) {
  const {current, update, patchMessage, send, stop} = conversations
  const {messages, draft, phase, room} = current
  const busy = phase==='thinking' || phase==='working'
  const list = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const [away,setAway] = useState(false)

  function change(patch:Partial<Draft>) {
    update(current.id,t=>({...t,draft:{...t.draft,...patch}}))
  }
  function toBottom() {
    const el = list.current!
    el.scrollTop = el.scrollHeight
    setAway(false)
  }
  useLayoutEffect(()=>{
    const observer = new ResizeObserver(()=>{
      list.current!.style.setProperty('--dock-height',dock.current!.offsetHeight+'px')
      if (!away && list.current?.clientHeight) toBottom()
    })
    observer.observe(list.current!)
    observer.observe(dock.current!)
    return ()=>observer.disconnect()
  },[away])
  useLayoutEffect(()=>{
    if (!away || phase==='thinking') toBottom()
  },[messages,phase,panelVisible,split,room?.pending])

  return <main className={room?'chat room-chat':'chat'} aria-label={current.title}>
    <div className="top-fade"/>
    {backToMain && <button className="round web-back" title="返回主要聊天" aria-label="返回主要聊天" onClick={backToMain}><Icon name="back"/></button>}
    <button className="list-trigger" aria-label="打开聊天、旁聊和 Room" onClick={showThreads}>
      <Icon name="list" size={19}/><span>聊天</span>
    </button>
    {room ? <button className="room-trigger" onClick={showPanel} aria-expanded={panelVisible}
      aria-label={current.title+' · '+counts(room.members)+' · Room 详情'} title={current.title+' · Room 详情'}>
      <RoomStack members={room.members}/>
      <strong>{current.title}</strong><small>{counts(room.members)}</small>
      <Icon name="chevronDown" size={15}/><Lens/>
    </button> : !panelVisible && <button className="agent-trigger" onClick={showPanel} aria-label={'打开 '+agent.name+' 的 Agent 面板'}
      title={agent.name+' · '+statusLabels[agent.status]}>
      <Avatar status={agent.status} size={54}/>
      <span>{agent.name}</span>
      <Lens/>
    </button>}
    <div className="messages" ref={list} onScroll={e=>{
      const el=e.currentTarget
      if(el.clientHeight) setAway(el.scrollHeight-el.scrollTop-el.clientHeight>40)
    }}>
      <div className="stream" role="log" aria-label="聊天消息">
        {!messages.length && (room ? <div className="new-thread">
          <RoomStack members={room.members}/><h2>{current.title}</h2>
          <p>{room.goal || '和成员一起开始讨论吧'}</p>
        </div> : <div className="new-thread"><Icon name="chat" size={28}/><h2>新旁聊</h2><p>和 {agent.name} 开始一段单独的对话</p></div>)}
        {messages.map((m,i)=>{
          const sender = m.senderId && speaker(m.senderId,agent.name)
          const prev = messages[i-1], next = messages[i+1]
          const item = work.items.find(it=>it.threadId===current.id && it.messageId===m.id)
          return <MessageRow key={m.id} message={m} sender={sender}
            item={item} onWork={()=>{
              if (item) return work.open(item.id)
              work.addTask(current.id,m.id,m.text || m.file!.name,sender?.name)
              toast('已加入我的待办')
            }}
            author={sender?.name ?? (m.role==='user'?'你':agent.name)}
            joinedTop={!m.divider && m.role===prev?.role && m.senderId===prev.senderId && !prev.reaction}
            joinedBottom={!next?.divider && m.role===next?.role && m.senderId===next.senderId && !m.reaction}
            reply={quote=>{change({quote});input.current?.focus()}}
            react={reaction=>patchMessage(m.id,{reaction})}
            remove={()=>remove(m.id)}
            openDetail={()=>openDetail(m.id)}
            toast={toast}/>
        })}
        {room?.pending.map(p=>{
          const author = speaker(p.senderId,agent.name)
          const repeated = room.pending.some(other=>other!==p && other.senderId===p.senderId)
          const question = repeated && messages.find(m=>m.id===p.requestId)?.text
          return <div className="room-pending" role="status" key={p.timer}>
            <Face person={author} thinking/><span>{author.name}</span><span className="room-ai">AI</span>
            <div className="typing" aria-label="正在生成"><i/><i/><i/></div>
            <button className="round" aria-label={'停止 '+author.name+' 生成'} title={'停止 '+author.name+' 生成'}
              onClick={()=>conversations.stopReplies(reply=>reply.timer===p.timer)}><Icon name="stop" size={15}/></button>
            {question && <small title={question}>{question}</small>}
          </div>
        })}
        {busy && <div className="typing" role="status" aria-label="正在生成"><i/><i/><i/></div>}
      </div>
    </div>
    <div className="chat-dock" ref={dock}>
      {away && <button className="round latest" aria-label="回到最新消息" onClick={toBottom}><Icon name="down" size={18}/></button>}
      <Composer {...{draft,change,send,stop,busy,input,enterToSend,toast}}
        room={room && {title:current.title,members:room.members,agentName:agent.name}}/>
    </div>
  </main>
}
