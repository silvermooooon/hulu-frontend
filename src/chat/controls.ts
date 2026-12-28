import { useCallback, useMemo } from 'react'
import { useSession, useSnapshot } from '../data/session'
import { createSource } from '../data/source'
import { useFeatures } from '../features'
import type { Drafts } from './conversations'
import type { ChatService, Draft, Thread } from './model'

// Chat remounts on navigation. A pending submission belongs to the session, not the editor.
const submissions = new WeakMap<ChatService,ReturnType<typeof createSource<Set<string>>>>()

export function useChatControls(thread:Thread, drafts:Drafts, paused:boolean) {
  const {chat,run} = useSession()
  const {messageQuote} = useFeatures()
  const {id,phase,controls} = thread
  const pending = submissions.get(chat) ?? createSource(new Set<string>())
  submissions.set(chat,pending)
  const active = useSnapshot(pending)
  const sendKey = JSON.stringify([id,'send'])
  const sending = !!controls?.sending || active.has(sendKey)
  const processing = phase==='thinking' || phase==='working'
  const canSend = !paused && (controls?.canSend ?? !processing)
  const canStop = controls?.canStop ?? (processing || !!thread.room)
  const stopTarget = thread.room ? undefined : controls?.stopTarget
  const stopKey = (replyId?:string)=>JSON.stringify([id,'stop',replyId,stopTarget])
  const stopping = (replyId?:string)=>!!controls?.stopping || active.has(stopKey(replyId))

  const submit = useCallback((key:string, request:()=>Promise<void>, accepted?:()=>void)=>{
    if (pending.getSnapshot().has(key)) return
    pending.set(new Set(pending.getSnapshot()).add(key))
    run(request().finally(()=>{
      const next = new Set(pending.getSnapshot())
      next.delete(key)
      pending.set(next)
    }),accepted)
  },[pending,run])

  const commands = useMemo(()=>{
    if (!chat.performMessageAction) return
    const key = (messageId:string)=>JSON.stringify([id,'message',messageId])
    return {
      pending:(messageId:string)=>active.has(key(messageId)),
      execute:(messageId:string,actionId:string)=>submit(key(messageId),async()=>chat.performMessageAction!(id,messageId,actionId)),
    }
  },[chat,id,active,submit])

  function send(draft:Draft) {
    if (!canSend || sending) return
    const input = messageQuote || !draft.quote ? draft : {...draft,quote:undefined}
    submit(sendKey,()=>chat.send(id,input),()=>drafts.sent(id,draft))
  }

  function stop(replyId?:string) {
    if (!canStop || stopping(replyId)) return
    submit(stopKey(replyId),()=>stopTarget===undefined ? chat.stop(id,replyId) : chat.stop(id,replyId,stopTarget))
  }

  return {processing,canSend,canStop,sending,stopping,send,stop,stopTarget,commands}
}

export type ChatActions = ReturnType<typeof useChatControls>
