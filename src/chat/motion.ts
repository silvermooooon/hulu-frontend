import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { motionAllowed } from '../motion/preference'
import type { Message } from './model'

export function scrollToLatest(el:HTMLElement, finish:()=>void) {
  let expected = el.scrollTop
  if (!motionAllowed() || el.scrollHeight-el.clientHeight-expected > 3*el.clientHeight) return finish()
  let remaining = 220
  const end = performance.now()+remaining
  function step(now:number) {
    // A wheel, keyboard or message jump takes precedence over the button.
    if (!el.isConnected || el.scrollTop!==expected) return
    const next = Math.min(remaining,end-now)
    if (next<=0 || !motionAllowed()) return finish()
    // Ease the remaining distance so a reply arriving mid-scroll moves the target, not the start.
    const bottom = el.scrollHeight-el.clientHeight
    el.scrollTop = bottom-(bottom-expected)*(next/remaining)**2
    expected = el.scrollTop
    remaining = next
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

export function useMessageMotion(messages:Message[],away:boolean,busy:boolean,loadingHistory=false) {
  const previous = useRef<Message[] | null>(null)
  const typingSpace = useRef(0)
  const typingRef = useCallback((node:HTMLElement|null)=>{
    if (!node) return
    // The ref detaches before React removes the indicator. Only the same commit may replace it.
    return ()=>{typingSpace.current=node.offsetHeight+parseFloat(getComputedStyle(node).marginTop)}
  },[])
  useLayoutEffect(()=>{
    const before = previous.current
    previous.current = messages
    const replaced = typingSpace.current
    typingSpace.current = 0
    if (loadingHistory || !before || messages===before || document.hidden || !motionAllowed()) return

    // Skip restored history, edits and bulk imports. A reply can include text and attachments.
    const count = messages.length-before.length
    if (count<=0 || count>3 || before.at(-1)?.id!==messages[before.length-1]?.id) return
    const question = before.at(-1)?.card
    const answered = !away && count===1 && question?.kind==='decision' && !question.result
      && messages[before.length-1].card?.result?.kind==='choice'
    for (let i=before.length;i<messages.length;i++) {
      const {id,role} = messages[i]
      const sent = role==='user'
      if (away && !sent) continue
      const row = document.getElementById('message-'+id)
      if (row && answered && sent) return revealChoiceReply(row)
      if (row && !busy && replaced>0 && count===1 && role==='agent') {
        const bubble = row.querySelector<HTMLElement>('.bubble')
        if (bubble) return revealReply(row,bubble,replaced)
      }
      row?.querySelector('.message')?.animate([
        {opacity:.12,transform:sent?'translateY(22px) scale(.94)':'translate(-5px,10px) scale(.985)'},
        {opacity:1,transform:'none'},
      ],{duration:sent?245:195,delay:(i-before.length)*32,fill:'backwards',easing:'cubic-bezier(.17,.8,.24,1)'})
    }
  },[messages,away,busy,loadingHistory])

  // Existing badges attach before this chat's first layout effect. Later refs run only for changed emoji.
  const badgeRef = useCallback((badge:HTMLElement|null)=>{
    if (!badge || !previous.current || document.hidden || !motionAllowed()) return
    badge.animate([
      {opacity:0,transform:'translateY(-4px) scale(.55)'},
      {opacity:1,transform:'scale(1.12)',offset:.55},
      {transform:'scale(1)'},
    ],{duration:260,easing:'ease-out'})
  },[])
  return {badgeRef,typingRef}
}

export function useReactionExit(reaction?:string) {
  const [last,setLast] = useState(reaction)
  const exit = useRef<HTMLSpanElement>(null)
  useLayoutEffect(()=>{
    if (reaction===last) return
    if (!exit.current || document.hidden || !motionAllowed()) return setLast(reaction)
    const move = exit.current.animate([
      {opacity:1,transform:'none'},
      {opacity:0,transform:'translateY(-4px) scale(.55)'},
    ],{duration:135,easing:'ease-out',fill:'forwards'})
    move.onfinish = ()=>setLast(undefined)
    return ()=>move.cancel()
  },[reaction,last])
  return {last,exit}
}

function revealReply(row:HTMLElement, bubble:HTMLElement, space:number) {
  const height = bubble.getBoundingClientRect().height
  if (!height || height>window.innerHeight) return
  const growth = row.getBoundingClientRect().height + parseFloat(getComputedStyle(row).marginTop) - space
  // Reveal full-size Markdown inside the bubble's rounded edge, without resizing its text.
  const move = bubble.animate([
    {height:Math.max(0,height-growth)+'px',overflow:'clip',opacity:.15},
    {height:height+'px',overflow:'clip',opacity:1},
  ],{duration:230,easing:'cubic-bezier(.22,.7,.26,1)'})
  return ()=>move.cancel()
}

function revealChoiceReply(row:HTMLElement) {
  const typing = row.nextElementSibling
  const incoming = typing?.classList.contains('typing') ? [row,typing] : [row]
  // Start with no extra space before the chat pins its bottom. Keep the text at its final size.
  const sizes = incoming.map(node=>({
    node,height:node.getBoundingClientRect().height,marginTop:getComputedStyle(node).marginTop,
  }))
  const moves = sizes.map(({node,height,marginTop})=>node.animate([
    {marginTop:-height+'px',opacity:0,visibility:'hidden'},
    {opacity:0,visibility:'hidden',offset:node===row ? .8 : .88},
    {marginTop,opacity:1,visibility:'visible'},
  ],{duration:270,delay:90,fill:'backwards',easing:'cubic-bezier(.18,.78,.22,1)'}))
  return ()=>{for (const move of moves) move.cancel()}
}
