import { useState } from 'react'
import { useSession, useSnapshot } from '../data/session'
import { createSource } from '../data/source'
import type { Draft } from './model'

export function useConversations() {
  const {chat} = useSession()
  const {threads,mainId,selected} = useSnapshot(chat)
  const current = threads.find(t=>t.id===selected)!
  const main = threads.find(t=>t.id===mainId)!
  const [drafts] = useState(createDrafts)
  return {current,main,threads,drafts}
}

export type Drafts = ReturnType<typeof createDrafts>
const emptyDraft:Draft = {text:'',files:[]}

// Input updates only the editor. Drafts survive thread and panel switches without refreshing thread or work data.
function createDrafts() {
  const state = createSource(new Map<string,Draft>())
  const read = (id:string)=>state.getSnapshot().get(id) ?? emptyDraft
  return {
    subscribe:state.subscribe,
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
