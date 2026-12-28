import { useState, type ReactNode } from 'react'
import { Dialog, Icon, Popover } from '../ui'
import { useSelectionMark } from '../motion/selection'
import type { Thread } from '../chat/model'
import type { Page, Visit } from './model'
import { useSession } from '../data/session'
import { useFeatures, type UIFeatures } from '../features'
import './navigation.css'
import { AppearanceSwitch } from '../glass/controls'
import { Lens } from '../glass/lens'
import { counts } from '../rooms/model'
import { modeNames } from './workMode'

const routes = {chat:'Main chat', search:'Search', feed:'Feed', ideas:'Ideas', goals:'My work', spaces:'Library', settings:'Settings'}
export type Destination = keyof typeof routes

export function destinationEnabled(key:Destination,features:UIFeatures) {
  if (key==='spaces') return features.library
  if (key==='feed' || key==='ideas' || key==='search') return features[key]
  return true
}

export function Rail({active, navigate, pendingCount=0}:{active:Page | 'chat'; navigate:(key:Destination)=>void; pendingCount?:number}) {
  const features = useFeatures()
  const selection = useSelectionMark()
  const [dismissedTip, setDismissedTip] = useState<Destination>()
  function item(key:Destination) {
    if (!destinationEnabled(key,features)) return null
    const count = key==='goals' ? pendingCount : 0
    return <button key={key} className={'nav-'+key} aria-label={routes[key]}
      data-tip={dismissedTip===key ? undefined : routes[key]}
      aria-description={count ? count+' pending' : undefined}
      aria-current={active===key?'page':undefined}
      onPointerLeave={()=>setDismissedTip(undefined)}
      onClick={event=>{
        if (event.detail) setDismissedTip(key)
        navigate(key)
      }}>
      {active===key && selection}
      <Icon name={key==='settings'?'menu':key} size={24}/>
      {count>0 && <span key={count} className="pending-count">{count}</span>}
    </button>
  }
  return <nav className="rail" aria-label="Main navigation">
    {item('chat')}{item('search')}{item('feed')}{item('ideas')}{item('goals')}
    {features.library && <hr/>}{item('spaces')}{item('settings')}
    <AppearanceSwitch/>
  </nav>
}

type ThreadsProps = {
  current: Thread
  main: Thread
  threads: Thread[]
  visit: Visit
  search: ()=>void
  createRoom: ()=>void
  children?: ReactNode
}

export function ThreadList({current,main,threads, visit, search, createRoom,children}:ThreadsProps) {
  const {chat,run} = useSession()
  const features = useFeatures()
  const team = !!current.room
  const canCreate = team ? features.rooms : features.sideChats
  const mode = team?'team':'personal'
  const [collapsed,setCollapsed] = useState({team:false,personal:false})
  const createLabel = team?'New room':'New side chat'
  const [menu,setMenu] = useState<{anchor:HTMLButtonElement; thread?: Thread}>()
  const [editing, edit] = useState<Thread>()
  const [archived, showArchived] = useState(false)
  const chosen = menu?.thread
  const active = threads.filter(t=>t!==main && !t.archived && !!t.room===team)
  const archive = threads.filter(t => t.archived)

  function create() {
    setCollapsed({...collapsed,[mode]:false})
    if (team) return createRoom()
    run(chat.create(),id=>visit(id))
  }

  function setArchive(thread:Thread, archived:boolean) {
    run(chat.archive(thread.id,archived),()=>{
      if (archived && thread.id===current.id) visit(main.id)
      setMenu(undefined)
    })
  }

  function row(thread:Thread) {
    if (thread.room) return <div className="thread room-thread" key={thread.id} data-selected={thread.id===current.id}>
      <button className="thread-title" title={thread.title} onClick={()=>visit(thread.id)}>
        <Icon name="room" size={19}/>
        <span><strong>{thread.title}</strong><small aria-hidden="true">{counts(thread.room.members)}</small></span>
        {thread.room.unread && <i className="room-unread" role="img" aria-label="Unread"/>}
      </button>
    </div>
    return <div className="thread" key={thread.id} data-selected={thread.id===current.id}>
      <button className="thread-title" title={thread.title} onClick={()=>visit(thread.id)}>{thread.title}</button>
      {thread!==main && <button aria-label={'Options for '+thread.title} className="round thread-actions"
        onClick={e=>setMenu(menu ? undefined : {anchor:e.currentTarget,thread})}><Icon name="more" size={16}/></button>}
    </div>
  }

  return <aside className="thread-list" aria-label="Chat list">
    <div className="thread-head">
      <h2>{modeNames[mode]}</h2>
      {(canCreate || archive.length>0) && <button className="round" aria-label="Chat options" title="Chat options and archive" onClick={e=>setMenu(menu?undefined:{anchor:e.currentTarget})}><Icon name="more" size={16}/></button>}
    </div>
    {features.search && <button className="thread-search" onClick={search}><Icon name="search" size={18}/>Search<Lens/></button>}
    {!team && row(main)}
    {children}
    {canCreate && <div className="thread-heading">
      <button aria-expanded={!collapsed[mode]} onClick={()=>setCollapsed({...collapsed,[mode]:!collapsed[mode]})}>
        {team?'Rooms':'Side chats'}<Icon name="chevronDown" size={14}/>
      </button>
      <button className="round" title={createLabel} aria-label={createLabel} onClick={create}>
        <Icon name="plus" size={16}/>
      </button>
    </div>}
    {canCreate && !collapsed[mode] && <div className={team?'thread-items room-items':'thread-items'}>
      {active.map(row)}
    </div>}
    {menu && <Popover anchor={menu.anchor} close={()=>setMenu(undefined)}>
      {chosen ? <>
        <button onClick={()=>{edit(chosen);setMenu(undefined)}}><Icon name="edit" size={17}/>Rename</button>
        <button onClick={()=>setArchive(chosen,true)}><Icon name="archive" size={17}/>Archive chat</button>
      </> : <>
        {canCreate && <button onClick={()=>{setMenu(undefined);create()}}><Icon name="plus" size={17}/>{createLabel}</button>}
        <button onClick={()=>{setMenu(undefined);showArchived(true)}}><Icon name="archive" size={17}/>Archived</button>
      </>}
    </Popover>}
    {editing && <Dialog close={()=>edit(undefined)} title="Rename side chat">
      <form onSubmit={e=>{
        e.preventDefault()
        if (editing.title.trim()) {
          run(chat.rename(editing.id,editing.title.trim()),()=>edit(undefined))
        }
      }}>
        <input className="field" aria-label="Side chat name" value={editing.title} autoFocus
          onChange={e=>edit({...editing,title:e.target.value})}/>
        <footer><button className="primary" disabled={!editing.title.trim()}>Save</button></footer>
      </form>
    </Dialog>}
    {archived && <Dialog title="Archived chats" close={()=>showArchived(false)}>
      {!archive.length && <p className="empty-note">No archived chats</p>}
      {archive.map(t=><div className="archive-row" key={t.id}>
        <span>{t.room?'Room · ':''}{t.title}</span><button onClick={()=>{
          setArchive(t,false)
          setCollapsed({...collapsed,[t.room?'team':'personal']:false})
        }}>{t.room?'Restore':'Unarchive'}</button>
      </div>)}
    </Dialog>}
  </aside>
}
