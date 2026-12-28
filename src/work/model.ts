import type { Source } from '../data/source'
import type { Thread } from '../chat/model'
import type { WorkTracking, WorkCommand } from './trackingModel'
import { answerLabel, type Answer, type ChatRequest, type Choice } from '../requests/model'

export type Resolution = Answer | {kind:'complete'}

export type WorkEntry = {
  id: string
  simulated?: boolean
  kind: 'task' | 'approval' | 'decision'
  title: string
  author?: string
  threadId?: string
  messageId?: string
  due?: string
  request?: string
  scope?: string
  choices?: Choice[]
  result?: Resolution
  canComplete?: boolean
  tracking?: WorkTracking
  note?: string
  resolvedAt?: string
}
export type TaskInput = {threadId:string; messageId:string; title:string; author?:string}
// Work entries and chat cards have different sources, so the view key never goes back as a business ID.
export type WorkItem = {key:string; source:string} & (
  | (WorkEntry & {fromCard:false})
  | (ChatRequest & {fromCard:true; threadId:string; messageId:string; day:string; due?:never; scope?:never})
)

export type WorkService = Source<WorkEntry[]> & {
  add: (task:TaskInput)=>Promise<void>
  resolve: (id:string, result?:Resolution, note?:string)=>Promise<void>
  control?: (command:WorkCommand)=>Promise<void>
}

// Snapshots use new objects to represent changes. Thread keys keep renamed, answered, or deleted cards in sync.
const cardsByThread = new WeakMap<Thread,WorkItem[]>()

function threadCards(thread:Thread) {
  const cached = cardsByThread.get(thread)
  if (cached) return cached
  const cards:WorkItem[] = []
  for (const message of thread.messages) {
    if (message.card) cards.push({
      ...message.card,key:'card:'+message.card.id,fromCard:true,source:thread.title,
      threadId:thread.id,messageId:message.id,day:message.day ?? 'Undated',
    })
  }
  cardsByThread.set(thread,cards)
  return cards
}

export function workItems(threads:Thread[], entries:WorkEntry[]):WorkItem[] {
  const cards = threads.flatMap(threadCards)
  const titles = new Map(threads.map(t=>[t.id,t.title]))
  return cards.concat(entries.map(entry=>{
    const title = entry.threadId===undefined ? undefined : titles.get(entry.threadId)
    const source = title!==undefined ? [title,entry.author].filter(Boolean).join(' · ') : 'Personal task'
    return {...entry,source,key:'work:'+entry.id,fromCard:false as const}
  }))
}

export function resultLabel(item:WorkItem) {
  const {result,choices,fromCard} = item
  if (!result) return ''
  if (result.kind==='complete') return 'Completed'
  if (fromCard && item.kind==='approval' && item.approval.simulated && result.kind==='allow') return 'Approved'
  if (fromCard || result.kind==='choice') return answerLabel(result,choices)
  return result.kind==='allow'?'Approved':'Rejected'
}

export type Category = 'Follow-up' | 'Goal'
export type Goal = {
  id: string
  title: string
  category: Category
  note?: string
  parent?: string
  done?: boolean
}

export type GoalService = Source<Goal[]> & {
  create: (input:Omit<Goal,'id'>)=>Promise<void>
  update: (id:string, change:Partial<Pick<Goal,'title'|'done'>>)=>Promise<void>
  remove: (id:string)=>Promise<void>
}
