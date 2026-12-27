import { useCallback, useLayoutEffect, useRef, useState } from 'react'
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
    const question = before.at(-1)?.card
    const answered = !away && count===1 && question?.kind==='decision' && !question.result
      && messages[before.length-1].card?.result?.kind==='choice'
    for (let i=before.length;i<messages.length;i++) {
      const {id,role} = messages[i]
      const sent = role==='user'
      if (away && !sent) continue
      const row = document.getElementById('message-'+id)
      if (row && answered && sent) return revealChoiceReply(row)
      row?.querySelector('.message')?.animate([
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
