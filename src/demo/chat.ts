import { messageFile, messageFiles, type AttachmentRef, type ChatService, type ChatState, type Draft, type Message, type Thread } from '../chat/model'
import { createSource } from '../data/source'
import { answerLabel } from '../requests/model'
import { mentionedAgents, participants, type Directory, type Pending, type Room } from '../rooms/model'
import { initialThreads, requestsLike, response } from './messages'
import { receipt } from './requests'
import { initialRooms, roomReply } from './rooms'

const clock = new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit'})
const newSideChat = 'New side chat'
type Turn = {requestId:string; draft:Draft} | {receipt:Message}

export function demoChat(signal:AbortSignal, directory:Directory, agentName:()=>string, seed=initialThreads):ChatService {
  const threads = seed.map(t=>({...t,controls:{canSend:true}}))
  const state = createSource<ChatState>({threads:[...threads,...initialRooms],mainId:'main',selected:'main'})
  const read = state.getSnapshot
  const timers = new Map<string,number>()
  const queues = new Map<string,Turn[]>()
  signal.addEventListener('abort',()=>{
    timers.forEach(timer=>clearTimeout(timer))
    timers.clear()
    queues.clear()
  })

  function cancel(key:string) {
    clearTimeout(timers.get(key))
    timers.delete(key)
  }

  function schedule(key:string, ms:number, next:()=>void) {
    cancel(key)
    timers.set(key,setTimeout(()=>{
      timers.delete(key)
      next()
    },ms))
  }

  function thread(id:string) {
    return read().threads.find(t=>t.id===id)!
  }

  function update(id:string, apply:(t:Thread)=>Thread) {
    state.set({...read(),threads:read().threads.map(t=>t.id===id?apply(t):t)})
  }

  function patch(id:string, messageId:string, apply:(message:Message)=>Message) {
    update(id,t=>({...t,messages:t.messages.map(m=>m.id===messageId?apply(m):m)}))
  }

  function stopReplies(id:string, match:(reply:Pending)=>boolean) {
    const pending = thread(id).room?.pending
    if (!pending?.length) return
    const keep = pending.filter(p=>{
      if (!match(p)) return true
      cancel(p.id)
      return false
    })
    update(id,t=>({...t,room:{...t.room!,pending:keep}}))
  }

  function postToRoom(origin:Thread, room:Room, draft:Draft, request:Message) {
    const id = origin.id
    const agents = mentionedAgents(request.text??'',participants(directory,room.members,agentName()))
    const pending = agents.map((agent,i)=>{
      const replyId = crypto.randomUUID()
      schedule(replyId,6000+i*1000,()=>{
        const reply = roomReply(origin,draft,request,agent,clock.format())
        update(id,t=>({
          ...t,messages:t.messages.concat(reply),
          room:{...t.room!,unread:read().selected!==id,pending:t.room!.pending.filter(p=>p.id!==replyId)},
        }))
      })
      return {id:replyId,senderId:agent.id,requestId:request.id}
    })
    update(id,t=>({
      ...t,messages:t.messages.concat({...request,senderId:directory.selfId}),
      room:{...room,pending:room.pending.concat(pending)},
    }))
  }

  function turnQueue(id:string) {
    let queued = queues.get(id)
    if (!queued) queues.set(id,queued=[])
    return queued
  }

  function enqueue(origin:Thread, request:Message, draft:Draft) {
    const {id} = origin
    const title = origin.title===newSideChat && !origin.messages.length ? (request.text || draft.files[0].name).slice(0,48) : origin.title
    const turn = {requestId:request.id,draft}
    const first = turnQueue(id).push(turn)===1
    const sent:Message = {...request,delivery:first?'processing':'queued',deliveryLabel:undefined}
    const messages = request.delivery==='failed' ? origin.messages.map(m=>m.id===request.id ? sent : m) : origin.messages.concat(sent)
    update(id,t=>({...(first ? beginTurn(t) : t),title,messages}))
    if (first) generate(id,turn)
  }

  function generate(id:string, turn:Turn) {
    if ('receipt' in turn) return schedule(id,850,()=>finish(id,[turn.receipt]))
    const {requestId,draft} = turn
    schedule(id,1300,()=>{
      update(id,t=>({...t,phase:'working'}))
      schedule(id,1700,()=>{
        const result = response(draft,clock.format())
        const task = result.find(m=>m.browser)
        if (task) schedule(task.id,15000,()=>{
          patch(id,task.id,m=>m.browser?.phase==='working'?{...m,browser:{...m.browser,phase:'done'}}:m)
        })
        if (requestsLike.test(draft.text)) patch(id,requestId,m=>({...m,reaction:'👍'}))
        finish(id,result)
      })
    })
  }

  function finish(id:string, replies?:Message[]) {
    const queue = queues.get(id)!
    const turn = queue.shift()!
    if (!queue.length) queues.delete(id)
    // Earlier submissions stay queued while approval is pending. Its receipt resumes the queue.
    const next = replies?.some(m=>m.card?.kind==='approval') ? undefined : queue[0]
    const done = replies && 'draft' in turn
    update(id,t=>{
      const messages = t.messages.map((m):Message=>{
        if ('requestId' in turn && m.id===turn.requestId) return {...m,delivery:done?'completed':'stopped',deliveryLabel:done?'Reply complete':undefined}
        if (next && 'requestId' in next && m.id===next.requestId) return {...m,delivery:'processing'}
        return m
      })
      const updated = {...t,messages:replies ? messages.concat(replies) : messages}
      return next ? beginTurn(updated) : {...updated,phase:done?'done':undefined,controls:{...t.controls,stopTarget:undefined}}
    })
    if (next) generate(id,next)
    else if (done) schedule(id,2300,()=>update(id,t=>({...t,phase:undefined})))
  }

  async function remove(id:string,messageId:string) {
    stopReplies(id,p=>p.requestId===messageId)
    update(id,t=>({...t,messages:t.messages.filter(m=>m.id!==messageId)}))
  }

  async function editAttachment({threadId,messageId,fileId}:AttachmentRef,text:string) {
    const changes = {text,modifiedAt:Date.now(),blob:undefined}
    patch(threadId,messageId,message=>{
      if (message.files) return {...message,files:message.files.map(file=>file.id===fileId ? {...file,...changes} : file)}
      return message.file ? {...message,file:{...message.file,...changes}} : message
    })
  }

  return {
    getSnapshot:read,subscribe:state.subscribe,
    select(id) {
      const next = thread(id)
      const threads = next.room?.unread
        ? read().threads.map(t=>t.id===id?{...t,room:{...t.room!,unread:false}}:t)
        : read().threads
      state.set({...read(),threads,selected:id})
    },
    async create(input) {
      const id = crypto.randomUUID()
      const next:Thread = {id,title:input?.title ?? newSideChat,messages:[]}
      if (input && 'members' in input) {
        next.room = {owner:directory.selfId,members:input.members,goal:input.goal,pending:[]}
      } else next.controls = {canSend:true}
      state.set({...read(),threads:[next,...read().threads]})
      return id
    },
    async rename(id,title,goal) {
      update(id,t=>({...t,title,room:t.room && goal!==undefined?{...t.room,goal}:t.room}))
    },
    async members(id,members) {
      const agents = participants(directory,members,agentName()).filter(p=>p.ai)
      stopReplies(id,p=>!agents.some(a=>a.id===p.senderId))
      update(id,t=>({...t,room:{...t.room!,members}}))
    },
    async archive(id,archived) {
      if (archived) stopReplies(id,()=>true)
      update(id,t=>({...t,archived}))
    },
    async send(id,draft) {
      const origin = thread(id)
      const text = draft.text.trim()
      const time = clock.format()
      if (!text && !draft.files.length) return
      if (awaitingApproval(origin.messages)) throw new Error('Approval required')
      const sent:Message = {id:crypto.randomUUID(),role:'user',time,text:text || undefined,quote:draft.quote}
      if (draft.files.length) sent.files = draft.files.map(file=>({...file,id:file.id ?? crypto.randomUUID(),createdAt:Date.now()}))
      if (origin.messages.at(-1)?.time!==time) sent.divider = time
      if (origin.room) {
        sent.delivery = 'saved'
        return postToRoom(origin,origin.room,draft,sent)
      }
      enqueue(origin,sent,draft)
    },
    async performMessageAction(id,messageId,actionId) {
      const origin = thread(id)
      const message = origin.messages.find(m=>m.id===messageId)
      if (actionId==='withdraw' && message?.delivery==='queued') {
        const keep = queues.get(id)!.filter(turn=>!('requestId' in turn) || turn.requestId!==messageId)
        if (keep.length) queues.set(id,keep)
        else queues.delete(id)
        patch(id,messageId,m=>({...m,delivery:undefined,deliveryLabel:'Withdrawn'}))
        return
      }
      if (actionId==='retry' && message?.delivery==='failed' && !awaitingApproval(origin.messages)) {
        enqueue(origin,message,{text:message.text ?? '',files:messageFiles(message),quote:message.quote})
        return
      }
      throw new Error('This message action is no longer available.')
    },
    async stop(id,replyId,stopTarget) {
      if (replyId) return stopReplies(id,p=>p.id===replyId)
      const {phase,controls} = thread(id)
      if (stopTarget!==undefined && stopTarget!==controls?.stopTarget) return
      if (phase!=='thinking' && phase!=='working') return
      cancel(id)
      finish(id)
    },
    async answer(id,messageId,requestId,result,note) {
      const origin = thread(id)
      const card = origin.messages.find(m=>m.id===messageId && m.card?.id===requestId)!.card!
      const time = clock.format()
      const reply:Message = {id:crypto.randomUUID(),role:'agent',time,text:receipt(card,result)}
      const generating = origin.phase==='thinking' || origin.phase==='working'
      update(id,t=>{
        const messages = t.messages.map(m=>m.id===messageId
          ? {...m,card:{...card,result,note,resolvedAt:time}} : m)
        if (card.kind==='decision') messages.push({
          id:crypto.randomUUID(),role:'user',time,text:answerLabel(result,card.choices),
        })
        if (generating) return {...t,messages:messages.concat(reply)}
        return beginTurn({...t,messages})
      })
      if (!generating) {
        const turn = {receipt:reply}
        turnQueue(id).unshift(turn)
        generate(id,turn)
      }
    },
    remove,
    async react(id,messageId,reaction) {
      patch(id,messageId,m=>({...m,reaction}))
    },
    editAttachment,
    editFile:(threadId,messageId,text)=>editAttachment({threadId,messageId},text),
    async removeAttachment({threadId,messageId,fileId}) {
      const message = thread(threadId).messages.find(m=>m.id===messageId)
      if (!message || !messageFile(message,fileId)) return
      const files = message.files?.filter(file=>file.id!==fileId)
      if (!files?.length && !message.text && !message.card && !message.browser) return remove(threadId,messageId)
      patch(threadId,messageId,m=>({...m,file:undefined,files}))
    },
    async controlBrowser(id,sessionId,action) {
      const phase = action==='take'?'manual':action==='release'?'done':'stopped'
      update(id,t=>({...t,messages:t.messages.map(m=>m.browser?.id===sessionId
        ? {...m,browser:{...m.browser,phase,returned:action==='release'}} : m)}))
    },
  }
}

export function awaitingApproval(messages:Message[]) {
  return messages.some(m=>m.card?.kind==='approval' && !m.card.result)
}

function beginTurn(thread:Thread):Thread {
  return {...thread,phase:'thinking',controls:{...thread.controls,stopTarget:crypto.randomUUID()}}
}
