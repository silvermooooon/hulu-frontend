import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Drafts } from '../chat/conversations'
import { attachmentRef, messageFiles, messageTitle, type AttachmentRef, type OpenAttachment, type Thread } from '../chat/model'
import { Dialog, Icon } from '../ui'
import type { Visit } from './model'
import './search.css'

type Hit = {
  thread:Thread
  message?:string
  file?:AttachmentRef
  name:string
  preview:string
  stamp:string
}

function matches(thread:Thread,key:string,texts?:(string|undefined)[]):Hit[] {
  const {messages} = thread
  const rows:Hit[] = []
  let match
  // Show only the latest text match for each conversation and list every attachment.
  for (let i=messages.length-1;i>=0;i--) {
    const m = messages[i]
    const text = texts ? texts[i] : m.text || m.card?.title
    if (!match && text?.includes(key)) match = m
    if (!key && match) break
    if (key) for (const file of messageFiles(m)) {
      if (file.name.toLowerCase().includes(key) || file.text?.toLowerCase().includes(key)) {
        rows.push({thread,file:attachmentRef(thread.id,m,file),name:file.name,preview:thread.title,stamp:m.day||m.time||''})
      }
    }
  }
  if (!key || thread.title.toLowerCase().includes(key) || match) {
    const excerpt = match || messages.at(-1)
    rows.unshift({
      thread,message:key ? match?.id : undefined,name:thread.title,
      preview:(excerpt && messageTitle(excerpt).replace(/[#*`]/g,'')) || thread.room?.goal || '',
      stamp:excerpt?.day || excerpt?.time || '',
    })
  }
  return rows
}

export function Search({drafts,threads,recent,visit,openFile,close}:{
  drafts:Pick<Drafts,'read'>
  threads:Thread[]
  recent:string[]
  visit:Visit
  openFile:OpenAttachment
  close:()=>void
}) {
  const [query,change] = useState('')
  const [index,choose] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const key = query.trim().toLowerCase()
  const searching = !!key
  const ordered = useMemo(()=>{
    const active = threads.filter(t=>!t.archived)
    const sorted = recent.flatMap(id=>active.filter(t=>t.id===id)).concat(active.filter(t=>!recent.includes(t.id)))
    // Build the text index after the first keyword and release it when search is cleared or closed.
    return sorted.map(thread=>({
      thread,
      texts:searching ? thread.messages.map(m=>(m.text || m.card?.title)?.toLowerCase()) : undefined,
    }))
  },[threads,recent,searching])
  const hits = useMemo(()=>{
    const results = ordered.flatMap(({thread,texts})=>matches(thread,key,texts))
    if (key) results.sort((a,b)=>Number(b.name.toLowerCase().includes(key))-Number(a.name.toLowerCase().includes(key)))
    return results
  },[ordered,key])

  useLayoutEffect(()=>{
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})
  },[index,key])

  function update(text:string) {
    change(text)
    choose(0)
  }
  function open(hit:Hit) {
    if (hit.file) openFile(hit.file.threadId,hit.file.messageId,hit.file.fileId)
    else visit(hit.thread.id,hit.message)
  }
  return <Dialog title="Search Hulu" className="search-dialog" close={close}>
    <div className="query">
      <Icon name="search" size={18}/>
      <input autoFocus ref={input} role="combobox" aria-expanded="true" aria-controls="search-results"
        aria-activedescendant={hits[index]?'hit-'+index:undefined} aria-label="Search" placeholder="Search" value={query}
        onChange={e=>update(e.target.value)}
        onKeyDown={e=>{
          if (e.nativeEvent.isComposing || !hits.length) return
          if (e.key==='Enter') {
            e.preventDefault()
            open(hits[index])
          }
          if (e.key==='ArrowDown' || e.key==='ArrowUp') {
            e.preventDefault()
            choose((index+(e.key==='ArrowDown'?1:-1)+hits.length)%hits.length)
          }
        }}/>
      {query && <button aria-label="Clear search" onClick={()=>{update('');input.current?.focus()}}><Icon name="close" size={11}/></button>}
    </div>
    <div ref={list} className="results" id="search-results" role="listbox" aria-label={key?'Search results':'Recent'}>
      {!key && <div className="results-heading">Recent</div>}
      {hits.map((hit,i)=><button id={'hit-'+i} key={JSON.stringify(hit.file ?? hit.thread.id)} role="option"
        aria-selected={i===index} tabIndex={-1} onMouseMove={()=>choose(i)} onClick={()=>open(hit)}>
        <Icon name={hit.file?'file':hit.thread.room?'room':'chat'} size={18}/>
        <span><strong>{hit.name}</strong><small>{hit.file ? hit.preview : hit.preview || drafts.read(hit.thread.id).text || 'New conversation'}</small></span>
        {hit.stamp && <time>{hit.stamp}</time>}
      </button>)}
      {!hits.length && <p className="empty-note">No results found</p>}
    </div>
  </Dialog>
}
