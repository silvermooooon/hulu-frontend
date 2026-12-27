import { useLayoutEffect, useRef, useState } from 'react'
import type { Drafts } from '../chat/conversations'
import { messageTitle, type Thread } from '../chat/model'
import { Dialog, Icon } from '../ui'
import type { Visit } from './model'
import './search.css'

type Hit = {
  thread:Thread
  message?:string
  file?:boolean
  name:string
  preview:string
  stamp:string
}

function matches(thread:Thread,key:string,draft:string):Hit[] {
  const reversed = thread.messages.slice().reverse()
  const last = reversed[0]
  const match = reversed.find(m=>(m.text || m.card?.title)?.toLowerCase().includes(key))
  const excerpt = match || last
  const rows:Hit[] = []
  if (!key || thread.title.toLowerCase().includes(key) || match) {
    rows.push({
      thread,message:key ? match?.id : undefined,name:thread.title,
      preview:(excerpt && messageTitle(excerpt).replace(/[#*`]/g,'')) || thread.room?.goal || draft || '新对话',
      stamp:excerpt?.day || excerpt?.time || '',
    })
  }
  if (key) for (const m of reversed) {
    if (m.file && (m.file.name.toLowerCase().includes(key) || m.file.text?.toLowerCase().includes(key))) {
      rows.push({thread,message:m.id,file:true,name:m.file.name,preview:thread.title,stamp:m.day||m.time})
    }
  }
  return rows
}

export function Search({drafts,threads,recent,visit,openFile,close}:{
  drafts:Pick<Drafts,'read'>
  threads:Thread[]
  recent:string[]
  visit:Visit
  openFile:(thread:string,message:string)=>void
  close:()=>void
}) {
  const [query,change] = useState('')
  const [index,choose] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const key = query.trim().toLowerCase()
  const active = threads.filter(t=>!t.archived)
  const ordered = recent.flatMap(id=>active.filter(t=>t.id===id)).concat(active.filter(t=>!recent.includes(t.id)))
  const hits = ordered.flatMap(t=>matches(t,key,drafts.read(t.id).text))
  if (key) hits.sort((a,b)=>Number(b.name.toLowerCase().includes(key))-Number(a.name.toLowerCase().includes(key)))

  useLayoutEffect(()=>{
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})
  },[index,key])

  function update(text:string) {
    change(text)
    choose(0)
  }
  function open(hit:Hit) {
    if (hit.file) openFile(hit.thread.id,hit.message!)
    else visit(hit.thread.id,hit.message)
  }
  return <Dialog title="搜索 Hulu" className="search-dialog" close={close}>
    <div className="query">
      <Icon name="search" size={18}/>
      <input autoFocus ref={input} role="combobox" aria-expanded="true" aria-controls="search-results"
        aria-activedescendant={hits[index]?'hit-'+index:undefined} aria-label="搜索" placeholder="搜索" value={query}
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
      {query && <button aria-label="清除搜索内容" onClick={()=>{update('');input.current?.focus()}}><Icon name="close" size={11}/></button>}
    </div>
    <div ref={list} className="results" id="search-results" role="listbox" aria-label={key?'搜索结果':'最近访问'}>
      {!key && <div className="results-heading">最近访问</div>}
      {hits.map((hit,i)=><button id={'hit-'+i} key={hit.thread.id+'/'+(hit.file?hit.message:'chat')} role="option"
        aria-selected={i===index} tabIndex={-1} onMouseMove={()=>choose(i)} onClick={()=>open(hit)}>
        <Icon name={hit.file?'file':hit.thread.room?'room':'chat'} size={18}/>
        <span><strong>{hit.name}</strong><small>{hit.preview}</small></span>
        <time>{hit.stamp}</time>
      </button>)}
      {!hits.length && <p className="empty-note">找不到结果</p>}
    </div>
  </Dialog>
}
