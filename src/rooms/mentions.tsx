import { useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { useSession } from '../data/session'
import { Face } from './identity'
import { participants, type Member, type Speaker } from './model'

export type ComposerRoom = {title:string; members:Member[]; agentName:string}
type Query = {start:number; end:number; value:string; index:number}

export function useMentions(room:ComposerRoom|undefined, input:RefObject<HTMLTextAreaElement|null>,
  text:string, change:(patch:{text:string})=>void) {
  const {directory} = useSession()
  const [query,setQuery] = useState<Query>()
  const menu = useRef<HTMLDivElement>(null)
  const caret = useRef<number>(undefined)
  const choices = room && query ? participants(directory,room.members,room.agentName).filter(person=>
    person.id!==directory.selfId && person.name.toLowerCase().includes(query.value.toLowerCase())
  ).sort((a,b)=>Number(b.mention===query.value)-Number(a.mention===query.value)) : []
  const open = !!query && (!query.value || choices.length>0)
  const selected = choices[query?.index??0]

  useLayoutEffect(()=>{
    if (caret.current!==undefined) {
      input.current?.focus()
      input.current?.setSelectionRange(caret.current,caret.current)
      caret.current = undefined
    }
    menu.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})
  },[query,input])

  function detect(value:string,end:number) {
    const match = value.slice(0,end).match(/(?<![\w.])@([^@\s]*)$/u)
    setQuery(match ? {start:end-match[0].length,end,value:match[1],index:0} : undefined)
  }

  function insert() {
    const {selectionStart:start,selectionEnd:end} = input.current!
    const before = text.slice(0,start)
    const prefix = before + (before && !/\s$/.test(before) ? ' @' : '@')
    caret.current = prefix.length
    change({text:prefix + text.slice(end)})
    detect(prefix,prefix.length)
  }

  function choose(person:Speaker) {
    const prefix = text.slice(0,query!.start)+'@'+person.mention+' '
    caret.current = prefix.length
    change({text:prefix + text.slice(query!.end)})
    setQuery(undefined)
  }

  function keyDown(event:KeyboardEvent<HTMLTextAreaElement>) {
    if (!query || !open || event.nativeEvent.isComposing) return
    if (event.key==='Escape') {
      event.stopPropagation()
      setQuery(undefined)
    } else if (selected && (event.key==='ArrowUp' || event.key==='ArrowDown')) {
      const offset = event.key==='ArrowUp' ? -1 : 1
      setQuery({...query,index:(query.index+offset+choices.length)%choices.length})
    } else if (selected && (event.key==='Tab' || (event.key==='Enter' && !event.shiftKey && !event.metaKey && !event.ctrlKey
      && query.value!==selected.mention && query.value!==selected.name))) {
      choose(selected)
    } else return
    event.preventDefault()
    return true
  }

  const options = open && <div className="room-mentions" id="room-mentions" ref={menu} role="listbox"
    aria-label="提及成员或 Agent" onMouseDown={e=>e.preventDefault()}>
    <div className="room-label">{choices.length?'提及成员或 Agent':'暂无可提及的成员或 Agent'}</div>
    {choices.map(person=><button key={person.id} id={'mention-'+person.id} role="option" tabIndex={-1}
      aria-selected={person===selected} onClick={()=>choose(person)}>
      <Face person={person}/><span>{person.mention}</span>
      {person.ai && <span className="room-ai">AI</span>}
      <small>{person.detail}</small>
    </button>)}
  </div>

  return {options,open,selected,detect,insert,keyDown,close:()=>setQuery(undefined)}
}
