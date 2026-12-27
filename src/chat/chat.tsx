import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Avatar } from '../agent/avatar'
import { statusLabels, type Agent } from '../agent/model'
import { useSession } from '../data/session'
import type { Drafts } from './conversations'
import { Composer } from './composer'
import { MessageRow } from './messages'
import { messageTitle, type Thread } from './model'
import { Icon } from '../ui'
import './chat.css'
import { Lens } from '../glass/lens'
import { counts, speaker } from '../rooms/model'
import { Face, RoomStack } from '../rooms/identity'
import type { Work } from '../work/useWork'
import { ApprovalCard } from '../requests/approval'
import { QuestionCard } from '../requests/question'

type ChatProps = {
  agent: Agent
  work: Pick<Work,'items'|'open'|'resolve'>
  current: Thread
  drafts: Drafts
  isMain: boolean
  input: RefObject<HTMLTextAreaElement|null>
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

export function Chat({agent,current,drafts,isMain,input,enterToSend,panelVisible,split,backToMain,showPanel,showThreads,toast,openDetail,remove,work}:ChatProps) {
  const {chat,directory,work:tasks,run} = useSession()
  const {messages, phase, room} = current
  const busy = phase==='thinking' || phase==='working'
  const links = useMemo(()=>new Map(work.items
    .filter(item=>item.threadId===current.id && item.messageId)
    .map(item=>[item.messageId,item])),[work.items,current.id])
  const approval = Array.from(links.values())
    .filter(item=>item.fromCard && item.kind==='approval').find(item=>!item.result)
  const hasRequests = messages.some(m=>m.card)
  const list = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const [away,setAway] = useState(false)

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
      title={agent.name+' · '+(approval?'需要批准':statusLabels[agent.status])}>
      <Avatar status={agent.status} size={54}/>
      <span>{agent.name}{approval && <small className="approval-label">
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
          <circle cx="6" cy="6" r="6" fill="currentColor"/>
          <path d="M6 5.5v3.4M6 3.1v.1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        需要批准
      </small>}</span>
      <Lens/>
    </button>}
    <div className="messages" ref={list} onScroll={e=>{
      const el=e.currentTarget
      if(el.clientHeight) setAway(el.scrollHeight-el.scrollTop-el.clientHeight>40)
    }}>
      <div className="stream" role="log" aria-label="聊天消息" data-requests={hasRequests}>
        {!messages.length && (room ? <div className="new-thread">
          <RoomStack members={room.members}/><h2>{current.title}</h2>
          <p>{room.goal || '和成员一起开始讨论吧'}</p>
        </div> : <div className="new-thread"><Icon name="chat" size={28}/><h2>{current.title}</h2><p>和 {agent.name} 开始一段单独的对话</p></div>)}
        {messages.map((m,i)=>{
          const sender = m.senderId ? speaker(directory,m.senderId,agent.name) : undefined
          const prev = messages[i-1], next = messages[i+1]
          const item = links.get(m.id)
          return <MessageRow key={m.id} message={m} sender={sender}
            question={m.card?.kind==='decision' && item && <QuestionCard card={m.card}
              paused={busy || !!approval} choose={choiceId=>work.resolve(item,{kind:'choice',choiceId})}/>}
            item={item} onWork={()=>{
              if (item) return work.open(item.key)
              run(tasks.add({threadId:current.id,messageId:m.id,title:messageTitle(m),author:sender?.name}),
                ()=>toast('已加入我的待办'))
            }}
            author={sender?.name ?? (m.role==='user'?'你':agent.name)}
            joinedTop={!m.divider && m.role===prev?.role && m.senderId===prev.senderId && !prev.reaction}
            joinedBottom={!next?.divider && m.role===next?.role && m.senderId===next.senderId && !m.reaction}
            reply={quote=>{drafts.change(current.id,{quote});input.current?.focus()}}
            react={reaction=>run(chat.react(current.id,m.id,reaction))}
            remove={()=>remove(m.id)}
            openDetail={()=>openDetail(m.id)}
            toast={toast}/>
        })}
        {room?.pending.map(p=>{
          const author = speaker(directory,p.senderId,agent.name)
          const repeated = room.pending.some(other=>other!==p && other.senderId===p.senderId)
          const question = repeated && messages.find(m=>m.id===p.requestId)?.text
          return <div className="room-pending" role="status" key={p.id}>
            <Face person={author} thinking/><span>{author.name}</span><span className="room-ai">AI</span>
            <div className="typing" aria-label="正在生成"><i/><i/><i/></div>
            <button className="round" aria-label={'停止 '+author.name+' 生成'} title={'停止 '+author.name+' 生成'}
              onClick={()=>run(chat.stop(current.id,p.id))}><Icon name="stop" size={15}/></button>
            {question && <small title={question}>{question}</small>}
          </div>
        })}
        {busy && <div className="typing" role="status" aria-label="正在生成"><i/><i/><i/></div>}
      </div>
    </div>
    <div className="chat-dock" ref={dock}>
      {away && <button className="round latest" aria-label="回到最新消息" onClick={toBottom}><Icon name="down" size={18}/></button>}
      {approval && <>
        <div id="approval-hint" role="status">需要批准。你可以继续输入，但发送功能会暂停，直到你允许或拒绝上方的请求。</div>
        <ApprovalCard key={approval.id} agentName={agent.name}
          approval={approval.approval} source={isMain?'主聊天':'旁聊“'+current.title+'”'}
          resolve={kind=>work.resolve(approval,{kind})}/>
      </>}
      <Composer threadId={current.id} {...{drafts,busy,input,enterToSend,toast}}
        send={draft=>run(chat.send(current.id,draft),()=>drafts.sent(current.id,draft))} stop={()=>run(chat.stop(current.id))}
        paused={!!approval} placeholder={!isMain && hasRequests?'Message in '+current.title:undefined}
        room={room && {title:current.title,members:room.members,agentName:agent.name}}/>
    </div>
  </main>
}
