import { useEffect, useRef, useState } from 'react'
import type { OpenAttachment, StartDiscussion, Thread } from '../chat/model'
import { Markdown } from '../files/markdown'
import { Dialog, Icon, Popover } from '../ui'
import { useSession, useSnapshot } from '../data/session'
import { useFeatures } from '../features'
import { downloadFile, fileAccess } from '../files/model'
import { asFile, attachments, itemRef, libraryKey, type LibraryItem, type Resource, type Section } from './model'
import './library.css'

type Props = {
  threads: Thread[]
  openFile: OpenAttachment
  onDraft: StartDiscussion
  toast: (text:string)=>void
}

const symbols = {
  Space: <><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></>,
  Document: <><rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 8h8m-8 4h8m-8 4h5"/></>,
  Image: <><rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-4 3 2 6-6 5 5"/></>,
  Video: <><rect x="2" y="3" width="20" height="18" rx="4"/><path d="m10 8 6 4-6 4Z"/></>,
  Audio: <path d="M2 10v4m5-9v14m5-17v20m5-16v12m5-8v4"/>,
  'System file': <path d="M2 7V5a2 2 0 0 1 2-2h5l3 4h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7h20"/>,
  Sort: <path d="M3 6h18M3 12h13M3 18h8"/>,
  Pinned: <path d="M8 3h8m-7 0v7l-4 4v2h14v-2l-4-4V3m-3 13v6"/>,
}

function Mark({kind}:{kind:keyof typeof symbols}) {
  return <svg className="lib-mark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {symbols[kind]}
  </svg>
}

const itemKey = (item:LibraryItem)=>libraryKey(itemRef(item))
const sectionLabels:Record<Section,string> = {
  Space:'Spaces', Document:'Documents', Image:'Images', Video:'Videos', Audio:'Audio', 'System file':'System files',
}
const sections = Object.keys(sectionLabels) as Section[]
const orders = ['Last opened','Last modified','Created'] as const

export function Library({threads,openFile,onDraft,toast}:Props) {
  const {library,run,files:service} = useSession()
  const {sideChats,search} = useFeatures()
  const data = useSnapshot(library)
  const [section,setSection] = useState<Section>('Space')
  const [query,setQuery] = useState('')
  const [group,setGroup] = useState('All')
  const [order,setOrder] = useState<typeof orders[number]>('Last opened')
  const [path,navigate] = useState<string[]>([])
  const [menu,setMenu] = useState<{anchor:HTMLElement;item?:LibraryItem}>()
  const menuFile = menu?.item?.source?.file
  const access = menuFile && fileAccess(menuFile,service)
  const [selection,select] = useState<string[]>()
  const [deleting,setDeleting] = useState<string[]>()
  const [create,setCreate] = useState<'Space'|'Document'>()
  const main = useRef<HTMLElement>(null)
  const active = data.items.find(item=>item.id===path.at(-1))
  const files = attachments(threads)
  const all:LibraryItem[] = [...files,...data.items]
  const key = search ? query.trim().toLowerCase() : ''
  const visible = all.filter(item=>{
    if (active) return item.parent===active.id
    if (key) return [item.name,item.group,item.body].some(v=>v?.toLowerCase().includes(key))
    if (section==='System file') return !!item.source
    return item.kind===section && (section!=='Space' || group==='All' || item.group===group)
  })
  const byKey = new Map(visible.map(item=>[itemKey(item),item]))
  const recentKeys = new Set(data.recent.map(libraryKey))
  const pinnedKeys = new Set(data.pinned.map(libraryKey))
  const recent = [...Array.from(recentKeys).flatMap(key=>byKey.get(key)??[]),
    ...visible.filter(item=>item.source && !recentKeys.has(itemKey(item)))]
  const sorted = order==='Last opened' ? [...recent,...visible.filter(item=>!item.source && !recentKeys.has(itemKey(item)))]
    : visible.sort((a,b)=>order==='Created'?b.created-a.created:b.modified-a.modified)
  const pinned = sorted.filter(item=>pinnedKeys.has(itemKey(item)))
  const available = visible.filter(item=>!item.source).map(item=>item.id)
  const title = active?.name || (key?'Search results':sectionLabels[section])
  const kind = active?'Document':section
  const overview = !active && !key && (section==='Space' || section==='Document')
  const compact = overview && !selection && sorted.length<=4 && recent.length===sorted.length
  const entries = compact && pinned.length ? [...pinned,...sorted.filter(item=>!pinnedKeys.has(itemKey(item)))] : sorted

  useEffect(()=>{
    function escape(e:KeyboardEvent) {
      if (e.key!=='Escape' || !main.current?.clientWidth || document.querySelector('dialog[open]') || document.activeElement?.closest('.work-area')) return
      if (selection) select(undefined)
      else if (active) navigate(path.slice(0,-1))
      else if (query) setQuery('')
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[selection,path,query])
  useEffect(()=>{main.current?.scrollTo(0,0)},[section,query,path])

  function visit(item:LibraryItem) {
    if (selection) {
      select(selection.includes(item.id)?selection.filter(id=>id!==item.id):[...selection,item.id])
      return
    }
    run(library.recent(itemRef(item)))
    if (item.source) openFile(item.source.threadId,item.source.messageId,item.source.fileId)
    else navigate([...path,item.id])
  }
  function pin(item:LibraryItem) {
    run(library.pin(itemRef(item),!pinnedKeys.has(itemKey(item))))
  }
  function remove(ids:string[]) {
    run(library.remove(ids),()=>{
      setDeleting(undefined)
      select(undefined)
      toast('Removed from Library.')
    })
  }
  function createItem(name:string,body:string,category:string) {
    run(library.create({kind:create!,name,body,group:create==='Space'?category:'You',parent:active?.id}),item=>{
      setGroup('All')
      setCreate(undefined)
      navigate([...path,item.id])
    })
  }
  function download(item:LibraryItem) {
    run(downloadFile(asFile(item,data.items),service))
  }
  function row(item:LibraryItem,preview=false) {
    const checked = !item.source && selection?.includes(item.id)
    const isPinned = pinnedKeys.has(itemKey(item))
    const parent = data.items.find(s=>s.id===item.parent)
    return <article className={preview?'lib-tile':'lib-row'} key={itemKey(item)} data-checked={checked}>
      <button className="lib-open" onClick={()=>visit(item)} aria-pressed={selection?!!checked:undefined}
        aria-label={item.name} aria-description={isPinned?'Pinned':undefined} title={item.name} disabled={!!selection && !!item.source}>
        {preview?<Preview item={item} docs={data.items.filter(d=>d.parent===item.id)}/>:<Mark kind={item.kind}/>}
        <span className="lib-label">
          <strong>{isPinned && <Mark kind="Pinned"/>}{item.name}</strong>
          <small>{parent && parent.name+' · '}{item.group}{compact && item.date && <time>{item.date}</time>}</small>
        </span>
        {!preview && item.date && <time>{item.date}</time>}
      </button>
      {selection ? !item.source && <span className="lib-check">{checked && <Icon name="check" size={15}/>}</span> :
        <button className="round" aria-label={'More options for '+item.name} onClick={event=>setMenu({anchor:event.currentTarget,item})}><Icon name="more" size={17}/></button>}
    </article>
  }

  return <section className="library" aria-label="Library">
    <aside className="lib-side">
      {search && <label>
        <Icon name="search" size={17}/>
        <input type="search" placeholder="Search" value={query} aria-label="Search the library" onChange={e=>{setQuery(e.target.value);select(undefined);navigate([])}}/>
      </label>}
      <nav aria-label="Library navigation">
        {sections.map(name=><div key={name}>
          {name==='Space' && <h3>Collections</h3>}
          {name==='Image' && <h3>Media</h3>}
          <button aria-current={!key && name===section?'page':undefined} onClick={()=>{
            setSection(name);setQuery('');setGroup('All');navigate([]);select(undefined)
          }}><Mark kind={name}/>{sectionLabels[name]}</button>
        </div>)}
      </nav>
    </aside>
    <main ref={main} className="lib-main">
      <div className="lib-content" key={active?.id ?? section}>
        {active && !selection && <button className="lib-back" onClick={()=>navigate(path.slice(0,-1))}>
          <Icon name="back" size={17}/>Back to {data.items.find(item=>item.id===path.at(-2))?.name || (key?'search results':sectionLabels[section])}
        </button>}
        <header>
          <h1>{selection?selection.length+' selected':title}</h1>
          <div className="lib-tools">
            {selection ? <>
              <button className="danger" disabled={!selection.length} onClick={()=>setDeleting(selection)}>Delete</button>
              <button onClick={()=>select(selection.length===available.length?[]:available)}>{selection.length===available.length?'Clear selection':'Select all'}</button>
              <button aria-label="Exit selection" onClick={()=>select(undefined)}><Icon name="close" size={17}/></button>
            </> : <>
              {active && <>
                <button aria-label="Download" title="Download" onClick={()=>download(active)}><Icon name="download" size={17}/></button>
                {sideChats && <button onClick={()=>onDraft(active.name,'Summarize the key points and next steps from “'+active.name+'.”',asFile(active,data.items))}><Icon name="chat" size={16}/>Use in side chat</button>}
              </>}
              {active?.kind!=='Document' && <>
                {!active && !!available.length && <button onClick={()=>select([])}>Select</button>}
                {!active && !!visible.length && <button aria-label={'Sort '+title} title={'Sort · '+order} onClick={e=>setMenu({anchor:e.currentTarget})}><Mark kind="Sort"/></button>}
                {(!key || active) && (kind==='Space' || kind==='Document') && <button className="lib-create" onClick={()=>setCreate(kind)}>
                  <Icon name="plus" size={15}/>Create {kind.toLowerCase()}
                </button>}
              </>}
            </>}
          </div>
        </header>
        {active?.kind==='Document' ? <section className="lib-reader">
          <p>{active.group} · {active.date}</p>
          <Markdown text={active.body!}/>
        </section> : <>
          {overview && !selection && <>
            {!compact && !!pinned.length && <><h2>Pinned</h2><div className="lib-grid">{pinned.map(item=>row(item,true))}</div></>}
            {!compact && !!recent.length && <><h2>Recent</h2><div className="lib-grid">{recent.slice(0,4).map(item=>row(item,true))}</div></>}
            {(!compact || section==='Space') && <div className="lib-categories">
              {!compact && <h2>All {sectionLabels[section].toLowerCase()}</h2>}
              {section==='Space' && ['All','Team','Project'].map(label=><button key={label} aria-pressed={group===label} onClick={()=>setGroup(label)}>{label}</button>)}
            </div>}
          </>}
          {selection && visible.some(item=>item.source) && <p className="lib-help">Chat attachments cannot be deleted from Library.</p>}
          {active && <p className="lib-help">{active.group} · {visible.length} {visible.length===1?'document':'documents'}</p>}
          {entries.length ? <div className={compact?'lib-grid':'lib-list'}>{entries.map(item=>row(item,compact))}</div> :
            <div className="lib-empty"><Mark kind={kind}/><strong>{key?'No results':'No '+sectionLabels[kind].toLowerCase()+' yet'}</strong>
              {!key && !active && kind!=='Space' && <span>From your conversations</span>}
            </div>}
        </>}
      </div>
    </main>
    {menu && <Popover anchor={menu.anchor} close={()=>setMenu(undefined)}>
      <div onClick={()=>setMenu(undefined)}>{menu.item ? <>
        <button onClick={()=>pin(menu.item!)}><Mark kind="Pinned"/>{pinnedKeys.has(itemKey(menu.item))?'Unpin':'Pin'}</button>
        {(!access || access.download) && <button onClick={()=>download(menu.item!)}><Icon name="download" size={17}/>Download</button>}
        {access?.saveCopy && menuFile && service?.saveCopy && <button
          onClick={()=>run(service.saveCopy!(menuFile),()=>toast('Copy saved.'))}><Icon name="copy" size={17}/>Save a copy</button>}
        {!menu.item.source && <button className="danger" onClick={()=>setDeleting([menu.item!.id])}><Icon name="trash" size={17}/>Delete</button>}
      </> : orders.map(name=><button key={name} aria-pressed={name===order} onClick={()=>setOrder(name)}>
        {name}{order===name && <Icon name="check" size={16}/>}
      </button>)}</div>
    </Popover>}
    {deleting && <Dialog title={'Delete '+deleting.length+' item'+(deleting.length===1?'?':'s?')} close={()=>setDeleting(undefined)}>
      <p>This removes the selected items from Library, including documents in any selected spaces. Chat attachments are excluded.</p>
      <footer><button onClick={()=>setDeleting(undefined)}>Cancel</button><button className="primary destructive" onClick={()=>remove(deleting)}>Delete</button></footer>
    </Dialog>}
    {create && <Create kind={create} close={()=>setCreate(undefined)} save={createItem}/>}
  </section>
}

function Create({kind,close,save}:{kind:'Space'|'Document';close:()=>void;save:(name:string,body:string,category:string)=>void}) {
  const [name,setName] = useState('')
  const [body,setBody] = useState('')
  const [group,setGroup] = useState('Team')
  return <Dialog title={'Create '+kind.toLowerCase()} close={close} className="lib-dialog">
    <form onSubmit={event=>{event.preventDefault();save(name.trim(),body.trim(),group)}}>
      <label>{kind} name<input className="field" required maxLength={70} value={name} onChange={e=>setName(e.target.value)}/></label>
      {kind==='Space'? <label>Category<select className="field" value={group} onChange={e=>setGroup(e.target.value)}><option>Team</option><option>Project</option></select></label>:
        <label>Body<textarea className="field" required rows={6} placeholder="Markdown supported" value={body} onChange={e=>setBody(e.target.value)}/></label>}
      <footer><button type="button" onClick={close}>Cancel</button><button className="primary" disabled={!name.trim() || (kind==='Document' && !body.trim())}>Create</button></footer>
    </form>
  </Dialog>
}

function Preview({item,docs}:{item:LibraryItem;docs:Resource[]}) {
  const sample = item.body?.trimStart().slice(0,700) ?? ''
  const title = sample.match(/^#{1,6}[ \t]+([^\n]+)/)
  const excerpt = title && title[1].trim()===item.name.replace(/\.(md|markdown)$/i,'')
    ? sample.slice(title[0].length).trimStart() : sample
  if (item.kind!=='Space' && (!excerpt || item.source && /\.rtf$/i.test(item.name))) return <span className="lib-preview"><Mark kind={item.kind}/></span>
  return <div className="lib-preview" style={{backgroundColor:item.color+'24'}} aria-hidden="true" inert>
    <div className="lib-paper">
      {item.kind==='Space' ? <>
        <span className="lib-art" style={{color:item.color}}>
          <svg viewBox="0 0 200 40" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
            {item.cover==='bars' ? [12,15,9,19,25,17,20,29,21,32,25,35].map((height,i)=>
              <rect key={i} x={7+i*16} y={40-height} width="10" height={height} opacity={i%2 ? .9 : .56} rx="2"/>) :
            item.cover==='shapes' ? <>
              <circle cx="38" cy="28" r="35" opacity=".55"/><circle cx="92" cy="14" r="39" opacity=".32"/>
              <path d="m72 40 45-39 40 39Z"/><rect x="146" y="-10" width="37" height="60" transform="rotate(30 164 20)" opacity=".68"/>
            </> : item.cover==='hills' ? <>
              <circle cx="143" cy="19" r="14"/><path d="M0 40 36 14 88 40Z" opacity=".46"/>
              <path d="m14 40 70-33 65 33Z" opacity=".76"/><path d="m92 40 93-23 15 5v18Z"/>
            </> : <>
              <path d="M0 29Q42 -9 74 19T146 17Q176 -1 200 10V40H0Z" opacity=".33"/>
              <path d="M0 25Q28 34 50 24T103 17Q140 34 200 19V40H0Z" opacity=".6"/>
              <path d="M0 35Q40 44 84 26T156 23Q174 28 200 22V40H0Z"/>
            </>}
          </svg>
        </span>
        {docs.slice(0,3).map(doc=><span key={doc.id} className="lib-doc">
          <Mark kind="Document"/><span>{doc.name}</span>
        </span>)}
      </> : <Markdown text={excerpt}/>}
    </div>
  </div>
}
