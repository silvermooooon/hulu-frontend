import type { ChatService, ChatState, HistoryEntry, Message } from '../chat/model'
import { createSource } from '../data/source'
import { initialThreads } from '../demo/messages'
import { awaitingApproval } from '../demo/chat'
import type { Attachment } from '../files/model'
import { observationNotes, reviewPlan } from './files'

const earlier:Message[] = [
  {id:'intake',role:'user',day:'Monday',time:'8:45 AM',divider:'Monday, 8:45 AM',
    text:'We have five interviews on Friday. What should we learn before we decide whether to keep the welcome screen?'},
  {id:'baseline',role:'agent',text:'Start with a baseline. Watch how people find their first task and note any time they spend looking for a way past the introduction.'},
  {id:'consent',role:'user',day:'Monday',time:'8:48 AM',text:'Keep interview notes private until we agree on a version to share.'},
  {id:'scope',role:'agent',day:'Monday',time:'8:48 AM',text:'I saved the notes in your private workspace.',
    card:{id:'scope-check',kind:'approval',title:'Save interview notes',request:'Keep the original notes in your private workspace.',
      result:{kind:'allow'},resolvedAt:'8:49 AM',
      approval:{provider:'Files',action:'Save notes',simulated:true,description:'No files were shared.',details:[]}}},
]

const later:Message[] = [
  {id:'observers',role:'user',time:'9:48 AM',text:'How should two observers divide the work?'},
  {id:'roles',role:'agent',time:'9:48 AM',text:'One person can watch the participant’s first click. The other can record the time and write down exactly what the participant says. Compare notes after the session.'},
  {id:'practice',role:'user',time:'9:49 AM',text:'Allow five minutes before the first interview to practice.'},
  {id:'checklist',role:'agent',time:'9:49 AM',files:[reviewPlan,observationNotes],
    text:'Before the first participant arrives, open both versions, reset the workspace and run through the task on the smaller phone. Check that the timer and the screen recording start together.'},
  {id:'sheet-question',role:'user',time:'9:50 AM',text:'Should we mark a pause as a failure?',
    quote:{id:'ask',author:'You',excerpt:'Make a session sheet for Friday so we can compare both versions side by side.'}},
  {id:'pause',role:'agent',time:'9:50 AM',text:'Record the pause and what happened next. Count a failure only if someone cannot create the task without help.'},
]

const failed:Message = {
  id:'review-sheet',role:'user',time:'9:51 AM',text:'Create a document for Friday’s onboarding review.',
  delivery:'failed',deliveryLabel:'Document request failed',
}

export function exampleThreads(retry:boolean) {
  return initialThreads.map(thread=>thread.id==='main'
    ? {...thread,messages:[...earlier,...thread.messages,...later,...(retry?[failed]:[])]} : thread)
}

const pageSize = 10

function metadata({blob,text:_,...file}:Attachment):Attachment {
  return {...file,mimeType:file.mimeType ?? blob?.type,size:file.size ?? blob?.size}
}

export function withHistory(base:ChatService,signal:AbortSignal,retry:boolean):ChatService {
  const {mainId} = base.getSnapshot()
  const messages = ()=>base.getSnapshot().threads.find(t=>t.id===mainId)!.messages
  let start = Math.max(0,messages().length-pageSize)
  let end:number|undefined
  let failFirstPage = retry
  const state = createSource(windowSnapshot())
  const publish = ()=>state.set(windowSnapshot())
  signal.addEventListener('abort',base.subscribe(publish),{once:true})

  return {
    ...base,...state,
    async send(id,draft) {
      if (id===mainId && end!==undefined) {
        start = Math.max(0,messages().length-pageSize)
        end = undefined
      }
      return base.send(id,draft)
    },
    async loadHistory(id,request,requestSignal) {
      await new Promise(resolve=>setTimeout(resolve,500))
      if (signal.aborted || requestSignal.aborted || id!==mainId) return 'unavailable'
      const rows = messages()
      // Only the retry example simulates a failed request, including a direct jump.
      if (failFirstPage) {
        failFirstPage = false
        throw new Error('The first sample page is temporarily unavailable.')
      }
      if (request==='earlier') start = Math.max(0,start-pageSize)
      else if (request==='later') end = (end ?? rows.length)+pageSize
      else if (request==='latest') {
        start = Math.max(0,rows.length-pageSize)
        end = undefined
      } else {
        const index = rows.findIndex(m=>m.id===request.messageId)
        if (index<0) return 'deleted'
        start = Math.max(0,index-Math.floor(pageSize/2))
        end = start+pageSize
      }
      publish()
      return 'loaded'
    },
  }

  function windowSnapshot():ChatState {
    const data = base.getSnapshot()
    const rows = messages()
    if (end!==undefined && end>=rows.length) end = undefined
    const index:HistoryEntry[] = rows.map(({id,role,time,day,text,file,files,card})=>({
      id,role,time,day,card,excerpt:text?.slice(0,90),
      file:file && metadata({...file,id:file.id ?? id}),
      files:files?.map(metadata),
    }))
    const page = rows.slice(start,end).map(message=>{
      if (message.delivery==='queued') return {...message,actions:[{id:'withdraw',label:'Withdraw'}]}
      if (message.delivery==='failed') return {...message,actions:[{id:'retry',label:'Retry',disabled:awaitingApproval(rows)}]}
      return message
    })
    return {...data,threads:data.threads.map(t=>t.id!==mainId ? t : {
      ...t,messages:page,history:{index,hasEarlier:start>0,hasLater:end!==undefined},
    })}
  }
}
