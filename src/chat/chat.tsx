import { useMemo, type RefObject } from 'react'
import type { Agent } from '../agent/model'
import { useSession } from '../data/session'
import { useChatControls } from './controls'
import type { Drafts } from './conversations'
import { Composer } from './composer'
import { MessageRow, type MessageActions } from './messages'
import { useMessageMotion } from './motion'
import { useHistory, type MessageTarget } from './history'
import { messageTitle, type Thread } from './model'
import { Icon } from '../ui'
import './chat.css'
import './motion.css'
import { speaker } from '../rooms/model'
import { Face, RoomStack } from '../rooms/identity'
import type { Work } from '../work/useWork'
import type { WorkItem } from '../work/model'
import { ApprovalCard } from '../requests/approval'
import { QuestionCard } from '../requests/question'

type ChatProps = Pick<MessageActions,'toast'|'openDetail'|'remove'> & {
  agent: Agent
  work: Pick<Work,'items'|'open'|'resolve'>
  current: Thread
  drafts: Drafts
  isMain: boolean
  input: RefObject<HTMLTextAreaElement|null>
  enterToSend: boolean
  panelVisible: boolean
  split: boolean
  jump?: MessageTarget
  clearJump: (found:boolean)=>void
  backToMain?: ()=>void
  approval?: Extract<WorkItem,{fromCard:true; kind:'approval'}>
}

export function Chat({agent,current,drafts,isMain,input,enterToSend,panelVisible,split,jump,clearJump,backToMain,approval,toast,openDetail,remove,work}:ChatProps) {
  const {chat,directory,work:tasks,run} = useSession()
  const {id:threadId, messages, room} = current
  const {open:openWork} = work
  const controls = useChatControls(current,drafts,!!approval)
  const busy = controls.processing
  const links = useMemo(()=>new Map(work.items
    .filter(item=>item.threadId===threadId && item.messageId)
    .map(item=>[item.messageId,item])),[work.items,threadId])
  const hasRequests = messages.some(m=>m.card)
  const history = useHistory({current,jump,clearJump,panelVisible,split,toast})
  const {list,stream,dock,away,locate} = history
  const {badgeRef,typingRef} = useMessageMotion(messages,away,busy,history.loading)
  const actions = useMemo<MessageActions>(()=>({
    toast, remove, openDetail, locate,
    reply(quote) {
      drafts.change(threadId,{quote})
      input.current?.focus()
    },
    react(id,reaction) {
      run(chat.react(threadId,id,reaction))
    },
    onWork(message,item,author) {
      if (item) return openWork(item.key)
      run(tasks.add({threadId,messageId:message.id,title:messageTitle(message),author}),
        ()=>toast('Added to My work'))
    },
  }),[toast,remove,openDetail,locate,drafts,threadId,input,run,chat,openWork,tasks])

  function joinedAt(index:number) {
    const prev = messages[index-1], next = messages[index]
    return !!prev && !!next && !next.divider && prev.role===next.role && prev.senderId===next.senderId
      && (!!room || !prev.reaction)
  }

  return <main className={room?'chat room-chat':'chat'} aria-label={current.title}>
    <div className="top-fade"/>
    {history.feedback}
    {backToMain && <button className="round web-back" title="Back to Main chat" aria-label="Back to Main chat" onClick={backToMain}><Icon name="back"/></button>}
    <div className="messages" ref={list} onScroll={e=>history.scroll(e.currentTarget)}>
      <div className="stream" ref={stream} role="log" aria-label="Chat messages" data-requests={hasRequests} data-web={messages.some(m=>m.browser)}>
        {history.earlier}
        {!messages.length && !history.earlier && !history.later && (room ? <div className="new-thread">
          <RoomStack members={room.members}/><h2>{current.title}</h2>
          <p>{room.goal || 'Start a discussion with your team.'}</p>
        </div> : <div className="new-thread"><Icon name="chat" size={28}/><h2>{current.title}</h2><p>Start a private chat with {agent.name}.</p></div>)}
        {messages.map((m,i)=>{
          const item = links.get(m.id)
          return <MessageRow key={m.id} message={m} badgeRef={badgeRef} dock={dock} item={item} actions={actions} directory={directory} agentName={agent.name}
            commands={m.actions && controls.commands}
            question={m.card?.kind==='decision' && item && <QuestionCard card={m.card}
              paused={!controls.canSend || controls.sending} choose={choiceId=>work.resolve(item,{kind:'choice',choiceId})}/>}
            joinedTop={joinedAt(i)} joinedBottom={joinedAt(i+1)}/>
        })}
        {history.later}
        {room?.pending.map(p=>{
          const author = speaker(directory,p.senderId,agent.name)
          const repeated = room.pending.some(other=>other!==p && other.senderId===p.senderId)
          const question = repeated && messages.find(m=>m.id===p.requestId)?.text
          return <div className="room-pending" role="status" key={p.id}>
            <Face person={author} thinking/><span>{author.name}</span><span className="room-ai">AI</span>
            <div className="typing" aria-label="Generating response"><i/><i/><i/></div>
            {controls.canStop && <button className="round" aria-label={'Stop '+author.name+'\'s response'} title={'Stop '+author.name+'\'s response'}
              disabled={controls.stopping(p.id)} onClick={()=>controls.stop(p.id)}><Icon name="stop" size={15}/></button>}
            {question && <small title={question}>{question}</small>}
          </div>
        })}
        {busy && <div className="typing" ref={typingRef} role="status" aria-label="Generating response"><i/><i/><i/></div>}
      </div>
    </div>
    <div className="chat-dock" ref={dock}>
      {away && <button className="round latest" aria-label="Jump to latest message" onClick={history.latest}><Icon name="down" size={18}/></button>}
      {approval && <>
        <div id="approval-hint" role="status">You can keep typing. Resolve the approval request above to send.</div>
        <ApprovalCard key={approval.id} agentName={agent.name}
          card={approval} source={isMain?'Main chat':'Side chat “'+current.title+'”'}
          resolve={kind=>work.resolve(approval,{kind})}/>
      </>}
      <Composer {...{threadId,drafts,controls,input,enterToSend,toast}}
        paused={!!approval} placeholder={!isMain && hasRequests?'Message in “'+current.title+'”':undefined}
        room={room && {title:current.title,members:room.members,agentName:agent.name}}/>
    </div>
  </main>
}
