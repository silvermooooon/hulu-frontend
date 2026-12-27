import { useMemo, useRef } from 'react'
import { useSession } from '../data/session'
import type { BrowserAction } from './session'

// Closing and reopening the pane must share any command still waiting for a snapshot.
export function useBrowserControl(threadId:string) {
  const {chat,run} = useSession()
  const sessions = useRef(new Map<string,Map<BrowserAction,Promise<void>>>())
  return useMemo(()=>({
    async waitForPending(sessionId:string) {
      const requests = sessions.current.get(sessionId)
      if (requests) await Promise.allSettled(requests.values())
    },
    send(sessionId:string,action:BrowserAction) {
      const requests = sessions.current.get(sessionId) ?? new Map<BrowserAction,Promise<void>>()
      const pending = requests.get(action)
      if (pending) return pending
      const request = chat.controlBrowser(threadId,sessionId,action).finally(()=>{
        requests.delete(action)
        if (!requests.size) sessions.current.delete(sessionId)
      })
      requests.set(action,request)
      sessions.current.set(sessionId,requests)
      run(request)
      return request
    },
  }),[chat,run,threadId])
}

export type BrowserControl = ReturnType<typeof useBrowserControl>
