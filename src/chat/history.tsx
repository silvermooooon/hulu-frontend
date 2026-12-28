import { useCallback, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useSession } from '../data/session'
import type { HistoryRequest, HistoryResult, Thread } from './model'
import { scrollToLatest } from './motion'

export type MessageTarget = {threadId:string; messageId:string}
type Attempt = {request:HistoryRequest; failed?:boolean}
type Options = {
  current: Thread
  jump?: MessageTarget
  clearJump: (found:boolean)=>void
  panelVisible: boolean
  split: boolean
  toast: (text:string)=>void
}

export function useHistory({current,jump,clearJump,panelVisible,split,toast}:Options) {
  const {chat} = useSession()
  const {id,messages,phase,room} = current
  const history = chat.loadHistory ? current.history : undefined
  const list = useRef<HTMLDivElement>(null)
  const stream = useRef<HTMLDivElement>(null)
  const dock = useRef<HTMLDivElement>(null)
  const pinnedTop = useRef<number|null>(history?.hasLater ? null : 0)
  const lastScroll = useRef(0)
  const anchor = useRef<{element:HTMLElement;top:number}>(undefined)
  const [away,setAway] = useState(!!history?.hasLater)
  const [attempt,setAttempt] = useState<Attempt>()
  const loading = !!attempt && !attempt.failed
  const locate = useCallback((messageId:string)=>setAttempt({request:{messageId}}),[])
  useLayoutEffect(()=>{
    if (!jump) return
    setAttempt({request:jump})
    return ()=>setAttempt(active=>active?.request===jump ? undefined : active)
  },[jump])

  function pin(el:HTMLDivElement) {
    el.scrollTop = el.scrollHeight
    pinnedTop.current = lastScroll.current = el.scrollTop
  }
  function toBottom() {
    pin(list.current!)
    setAway(false)
  }
  function latest() {
    if (history?.hasLater) setAttempt({request:'latest'})
    else scrollToLatest(list.current!,toBottom)
  }
  function readPosition(el:HTMLDivElement) {
    // A scroll from pin() can arrive after the next line wrap, before ResizeObserver runs.
    if (el.scrollTop===pinnedTop.current || !el.clientHeight) return
    const reading = !!history?.hasLater || el.scrollHeight-el.scrollTop-el.clientHeight>40
    pinnedTop.current = reading ? null : el.scrollTop
    setAway(reading)
  }
  function scroll(el:HTMLDivElement) {
    const previous = lastScroll.current
    lastScroll.current = el.scrollTop
    readPosition(el)
    if (anchor.current) anchor.current.top = anchor.current.element.getBoundingClientRect().top
    if (attempt || !history || !chat.loadHistory) return
    if (el.scrollTop<previous && el.scrollTop<48 && history.hasEarlier) setAttempt({request:'earlier'})
    if (el.scrollTop>previous && el.scrollHeight-el.scrollTop-el.clientHeight<48 && history.hasLater) setAttempt({request:'later'})
  }
  useLayoutEffect(()=>{
    const el = list.current!, controls = dock.current!
    let height = 0
    const align = ()=>{
      const next = controls.offsetHeight
      if (height!==next) {
        height = next
        el.style.setProperty('--dock-height',height+'px')
      }
      if (pinnedTop.current!==null && el.clientHeight) pin(el)
    }
    const observer = new ResizeObserver(()=>{
      // Native scrollIntoView changes the position before dispatching its scroll event.
      if (pinnedTop.current!==null) readPosition(el)
      align()
    })
    observer.observe(el)
    observer.observe(controls)
    observer.observe(stream.current!,{box:'border-box'})
    queueMicrotask(align)
    return ()=>observer.disconnect()
  },[panelVisible,split,history?.hasLater])

  const previousMessages = useRef(messages)
  useLayoutEffect(()=>{
    const previous = previousMessages.current
    previousMessages.current = messages
    if (loading) {
      // Measure the same row, including any change to the day divider or page button above it.
      const mark = anchor.current
      if (mark?.element.isConnected && previous[0]?.id!==messages[0]?.id) {
        const el = list.current!
        el.scrollTop += mark.element.getBoundingClientRect().top - mark.top
        lastScroll.current = el.scrollTop
        anchor.current = undefined
      }
      return
    }
    // Sending while reading an old page may replace it with a shorter window.
    const last = messages.at(-1)
    const sent = last?.role==='user' && previous.at(-1)?.id!==last.id && !previous.some(m=>m.id===last.id)
    if (!history?.hasLater && (pinnedTop.current!==null || sent)) toBottom()
  },[messages,phase,room?.pending,loading,history?.hasLater])

  const finish = useEffectEvent((request:HistoryRequest,result:HistoryResult)=>{
    const el = list.current!
    let found = false
    if (result==='deleted') toast('Original message was deleted.')
    else if (result==='unavailable') toast('This message is unavailable.')
    else if (typeof request==='object') {
      const row = document.getElementById('message-'+request.messageId)
      if (row) {
        found = true
        row.scrollIntoView({block:'center'})
        row.dataset.located = ''
        window.setTimeout(()=>delete row.dataset.located,950)
      } else toast('The original message has not been loaded.')
    } else if (request==='latest') toBottom()
    lastScroll.current = el.scrollTop
    readPosition(el)
    setAttempt(undefined)
    if (jump) clearJump(found && request===jump)
  })

  useLayoutEffect(()=>{
    if (!attempt || attempt.failed) return
    const {request} = attempt
    const controller = new AbortController()
    const {signal} = controller
    const el = list.current!
    pinnedTop.current = null
    const element = request==='earlier' && el.querySelector<HTMLElement>('.row')
    if (element) anchor.current = {element,top:element.getBoundingClientRect().top}
    async function load() {
      if (typeof request==='object' && document.getElementById('message-'+request.messageId)) return 'loaded'
      if (!chat.loadHistory) return current.history ? 'unavailable' : 'deleted'
      const target = typeof request==='object' ? {messageId:request.messageId} : request
      return chat.loadHistory(id,target,signal)
    }
    load().then(result=>{
      // Allow the incoming thread and any file split to finish measuring before scrolling.
      requestAnimationFrame(()=>{if (!signal.aborted) finish(request,result)})
    },()=>{
      if (!signal.aborted) setAttempt({request,failed:true})
    })
    return ()=>{
      controller.abort()
      anchor.current = undefined
    }
  },[attempt,chat,id])

  function edge(direction:'earlier'|'later') {
    if (!chat.loadHistory || !(direction==='earlier'?history?.hasEarlier:history?.hasLater)) return null
    const active = attempt?.request===direction
    const label = direction==='earlier'?'earlier messages':'newer messages'
    return <div className="history-edge">
      <button disabled={loading} aria-busy={active && loading} onClick={()=>setAttempt({request:direction})}>
        {active ? loading?'Loading '+label+'…':'Could not load '+label+'. Retry' : 'Load '+label}
      </button>
    </div>
  }
  const target = attempt?.request
  const feedback = attempt && chat.loadHistory && (target==='latest' ||
    (typeof target==='object' && !messages.some(m=>m.id===target.messageId))) &&
    <div className="history-status" role="status">
      {attempt.failed ? <>Could not load messages. <button onClick={()=>setAttempt({request:attempt.request})}>Retry</button></>
        : 'Loading messages…'}
      <button onClick={()=>{
        setAttempt(undefined)
        if (jump) clearJump(false)
      }}>Cancel</button>
    </div>
  return {list,stream,dock,away,scroll,latest,locate,loading,feedback,earlier:edge('earlier'),later:edge('later')}
}
