import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react'
import { motionAllowed } from '../motion/preference'
import type { Message } from './model'

export function useMessageMotion(messages:Message[],away:boolean) {
  const previous = useRef<Message[] | null>(null)
  useLayoutEffect(()=>{
    const before = previous.current
    previous.current = messages
    if (!before || messages===before || document.hidden || !motionAllowed()) return

    // Skip restored history, edits and bulk imports. A reply can include text and attachments.
    const count = messages.length-before.length
    if (count<=0 || count>3 || before.at(-1)?.id!==messages[before.length-1]?.id) return
    for (let i=before.length;i<messages.length;i++) {
      const {id,role} = messages[i]
      const sent = role==='user'
      if (away && !sent) continue
      const bubble = document.getElementById('message-'+id)?.querySelector('.message')
      bubble?.animate([
        {opacity:.12,transform:sent?'translateY(22px) scale(.94)':'translate(-5px,10px) scale(.985)'},
        {opacity:1,transform:'none'},
      ],{duration:sent?245:195,delay:(i-before.length)*32,fill:'backwards',easing:'cubic-bezier(.17,.8,.24,1)'})
    }
  },[messages,away])

  // Existing badges attach before this chat's first layout effect. Later refs run only for changed emoji.
  return useCallback((badge:HTMLElement|null)=>{
    if (!badge || !previous.current || document.hidden || !motionAllowed()) return
    badge.animate([
      {opacity:0,transform:'translateY(-4px) scale(.55)'},
      {opacity:1,transform:'scale(1.12)',offset:.55},
      {transform:'scale(1)'},
    ],{duration:260,easing:'ease-out'})
  },[])
}

// The panel unmounts immediately. Animate the remaining viewport without interpolating its width.
export function usePanelReturn(list:RefObject<HTMLElement|null>,open:boolean) {
  const wasOpen = useRef(open)
  useLayoutEffect(()=>{
    const closing = wasOpen.current && !open
    wasOpen.current = open
    if (!closing || document.hidden || !motionAllowed()) return
    const settle = list.current?.animate([{translate:'-18px 0',opacity:.78},{translate:'0 0',opacity:1}],
      {duration:180,easing:'cubic-bezier(.18,.78,.22,1)'})
    return ()=>settle?.cancel()
  },[open,list])
}
