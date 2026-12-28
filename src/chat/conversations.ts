import { useEffect, useMemo, useState } from 'react'
import { isUpload } from './uploads'
import { useSession, useSnapshot } from '../data/session'
import { createSource } from '../data/source'
import { useFeatures, type UIFeatures } from '../features'
import type { Draft, Message, Thread } from './model'

export function threadEnabled(thread:Thread,mainId:string,{rooms,sideChats}:Pick<UIFeatures,'rooms'|'sideChats'>) {
  return thread.id===mainId || (thread.room ? rooms : sideChats)
}

// Keep browser history readable and preserve snapshot identity for unchanged threads.
const browserFree = new WeakMap<Thread,Thread>()
function withoutBrowser(thread:Thread) {
  const cached = browserFree.get(thread)
  if (cached) return cached
  const visible = thread.messages.some(m=>m.browser)
    ? {...thread,messages:thread.messages.map(m=>m.browser ? {...m,text:m.text || m.browser.title,browser:undefined} : m)}
    : thread
  browserFree.set(thread,visible)
  return visible
}

export function useConversations() {
  const {chat} = useSession()
  const {rooms,sideChats,browser} = useFeatures()
  const {threads:all,mainId,selected} = useSnapshot(chat)
  const threads = useMemo(()=>{
    const allowed = rooms && sideChats ? all : all.filter(t=>threadEnabled(t,mainId,{rooms,sideChats}))
    return browser ? allowed : allowed.map(withoutBrowser)
  },[all,mainId,rooms,sideChats,browser])
  const main = threads.find(t=>t.id===mainId)!
  const current = threads.find(t=>t.id===selected && !t.archived) ?? main
  const indexed = useMemo(()=>threads.some(t=>t.history?.index?.length) ? threads.map(withIndex) : threads,[threads])
  const [drafts] = useState(createDrafts)
  useEffect(()=>drafts.dispose,[drafts])
  return {current,main,threads,indexed,drafts}
}

// Only the chat stream uses the page window. Other views prefer loaded messages over summaries.
const projections = new WeakMap<Thread,Thread>()
function withIndex(thread:Thread) {
  const index = thread.history?.index
  if (!index?.length) return thread
  const cached = projections.get(thread)
  if (cached) return cached
  const rows = new Map<string,Message>()
  for (const {excerpt,...entry} of index) rows.set(entry.id,{...entry,text:excerpt})
  for (const message of thread.messages) rows.set(message.id,message)
  const view = {...thread,messages:[...rows.values()]}
  projections.set(thread,view)
  return view
}

export type Drafts = ReturnType<typeof createDrafts>
const emptyDraft:Draft = {text:'',files:[]}

// Input updates only the editor. Drafts survive thread and panel switches without refreshing thread or work data.
function createDrafts() {
  const state = createSource(new Map<string,Draft>())
  const read = (id:string)=>state.getSnapshot().get(id) ?? emptyDraft
  return {
    subscribe:state.subscribe,
    dispose() {
      for (const draft of state.getSnapshot().values()) {
        for (const file of draft.files) if (isUpload(file)) file.controller.abort()
      }
    },
    read,
    change(id:string,patch:Partial<Draft>) {
      state.set(new Map(state.getSnapshot()).set(id,{...read(id),...patch}))
    },
    sent(id:string,submitted:Draft) {
      if (read(id)!==submitted) return
      const next = new Map(state.getSnapshot())
      next.delete(id)
      state.set(next)
    },
  }
}
