import { useRef, useState } from 'react'
import type { ChatFile } from '../files/files'
import type { BrowserSession } from '../browser/session'
import { initialThreads, requestsLike, response } from './demo'
import { initialRooms } from '../rooms/demo'
import { mentionedAgents, roomReply, type Member, type Pending, type Room, type RoomInput, type SenderId } from '../rooms/model'

export type Message = {
  id: string
  role: 'user' | 'member' | 'agent'
  senderId?: SenderId
  time: string
  day?: string
  divider?: string
  text?: string
  file?: ChatFile
  browser?: BrowserSession
  reaction?: string
  quote?: Quote
}

export type Quote = { id: string; author: string; excerpt: string }
export type Draft = { text: string; files: ChatFile[]; quote?: Quote }
export type Thread = {
  id: string
  title: string
  messages: Message[]
  draft: Draft
  room?: Room
  archived?: boolean
  phase?: 'thinking' | 'working' | 'done'
}

function messageTime() {
  return new Date().toLocaleTimeString('zh-CN',{hour:'numeric',minute:'2-digit',hour12:false})
}

export function useConversations(agentName:string) {
  const [threads, setThreads] = useState(()=>initialThreads.concat(initialRooms))
  const [selected, setSelected] = useState('main')
  const active = useRef(selected)
  const current = threads.find(t => t.id === selected)!
  const timers = useRef(new Map<string, number>())

  function update(id: string, apply: (t: Thread) => Thread) {
    setThreads(list => list.map(t => t.id === id ? apply(t) : t))
  }

  function select(id:string) {
    active.current = id
    setSelected(id)
    if (threads.find(t=>t.id===id)?.room?.unread) {
      update(id,t=>({...t,room:{...t.room!,unread:false}}))
    }
  }

  function create(input?:RoomInput) {
    const id = crypto.randomUUID()
    const thread: Thread = {id,title:input?.title??'新旁聊',draft:{text:'',files:[]},messages:[]}
    if (input) thread.room = {owner:'me',members:input.members,goal:input.goal,pending:[]}
    setThreads(list => [list[0], thread, ...list.slice(1)])
    select(id)
  }

  function patchMessage(id: string, change: Partial<Message>) {
    update(selected, t => ({...t, messages:t.messages.map(m => m.id === id ? {...m,...change} : m)}))
  }

  function remove(id: string) {
    stopReplies(p=>p.requestId===id)
    update(selected, t => ({
      ...t, messages:t.messages.filter(m => m.id !== id),
      draft:t.draft.quote?.id === id ? {...t.draft, quote:undefined} : t.draft,
    }))
  }

  function stop() {
    window.clearTimeout(timers.current.get(selected))
    timers.current.delete(selected)
    update(selected, t => ({...t, phase:undefined}))
  }

  function stopReplies(match:(reply:Pending)=>boolean) {
    const cancelled = current.room?.pending.filter(match)
    if (!cancelled?.length) return
    cancelled.forEach(p=>window.clearTimeout(p.timer))
    update(selected,t=>({...t,room:{...t.room!,pending:t.room!.pending.filter(p=>!cancelled.includes(p))}}))
  }

  function setMembers(members:Member[]) {
    stopReplies(p=>!members.some(m=>m.agent && p.senderId==='bot-'+m.id))
    update(selected,t=>({...t,room:{...t.room!,members}}))
  }

  function archiveRoom() {
    stopReplies(()=>true)
    update(selected,t=>({...t,archived:true}))
  }

  function postToRoom(room:Room, sent:Message[], request:Message) {
    sent.forEach(m=>m.senderId='me')
    const agents = mentionedAgents(request.text??'', room.members, agentName)
    const pending = agents.map((agent,i)=>{
      const timer = window.setTimeout(()=>{
        const reply = roomReply(current,request,agent,messageTime())
        update(selected,t=>({
          ...t,messages:t.messages.concat(reply),
          room:{...t.room!,unread:active.current!==selected,pending:t.room!.pending.filter(p=>p.timer!==timer)},
        }))
      },6000+i*1000)
      return {timer,senderId:agent.id,requestId:request.id}
    })
    update(selected,t=>({
      ...t, messages:t.messages.concat(sent), draft:{text:'',files:[]},
      room:{...room,pending:room.pending.concat(pending)},
    }))
  }

  function send() {
    const draft = current.draft
    const text = draft.text.trim()
    const time = messageTime()
    const sent: Message[] = draft.files.map(file => ({id:crypto.randomUUID(),role:'user',time,file}))
    if (text) sent.push({id:crypto.randomUUID(), role:'user', time, text})
    if (!sent.length || current.phase === 'thinking' || current.phase === 'working') return
    const last = sent[sent.length - 1]
    last.quote = draft.quote
    if (current.messages.at(-1)?.time !== time) sent[0].divider = time
    if (current.room) return postToRoom(current.room,sent,last)
    const title = current.title === '新旁聊' ? (text || sent[0].file!.name).slice(0, 18) : current.title
    update(selected, t => ({...t, title, messages:t.messages.concat(sent), draft:{text:'',files:[]}, phase:'thinking'}))

    function schedule(next: () => void, ms: number) {
      window.clearTimeout(timers.current.get(selected))
      timers.current.set(selected, window.setTimeout(next, ms))
    }
    schedule(() => {
      update(selected, t => ({...t, phase:'working'}))
      schedule(() => {
        const result = response(draft,time)
        const task = result.find(m=>m.browser)
        if (task) window.setTimeout(()=>{
          update(selected,t=>({...t,messages:t.messages.map(m=>
            m.id===task.id && m.browser?.phase==='working' ? {...m,browser:{...m.browser,phase:'done'}} : m
          )}))
        },15000)
        if (requestsLike.test(text)) patchMessage(last.id,{reaction:'👍'})
        update(selected, t => ({...t, phase:'done', messages:t.messages.concat(result)}))
        schedule(stop, 2300)
      }, 1700)
    }, 1300)
  }

  return { threads, current, select, create, update, patchMessage, remove, send, stop, stopReplies, setMembers, archiveRoom }
}

export type Conversations = ReturnType<typeof useConversations>
