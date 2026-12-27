import { useState } from 'react'
import { Dialog, Icon, Popover } from '../ui'
import type { Thread } from '../chat/model'
import type { Page, Visit } from './model'
import { useSession } from '../data/session'
import './navigation.css'
import { AppearanceSwitch } from '../glass/controls'
import { Lens } from '../glass/lens'
import { RoomDialog } from '../rooms/form'
import type { RoomInput } from '../rooms/model'

const routes = {chat:'聊天', search:'搜索', feed:'动态', ideas:'点子', goals:'我的事项', spaces:'资源库', settings:'设置'}
export type Destination = keyof typeof routes

export function Rail({active, navigate, pendingCount=0}:{active:Page | 'chat'; navigate:(key:Destination)=>void; pendingCount?:number}) {
  function item(key:Destination) {
    const count = key==='goals' ? pendingCount : 0
    return <button key={key} className={'nav-'+key} aria-label={routes[key]} data-tip={routes[key]}
      aria-description={count ? count+' 项待处理' : undefined}
      aria-current={active===key?'page':undefined} onClick={() => navigate(key)}>
      <Icon name={key==='settings'?'menu':key} size={24}/>
      {count>0 && <span className="pending-count">{count}</span>}
    </button>
  }
  return <nav className="rail" aria-label="功能">
    {item('chat')}{item('search')}{item('feed')}{item('ideas')}{item('goals')}
    <hr/>{item('spaces')}{item('settings')}
    <AppearanceSwitch/>
  </nav>
}

type ThreadsProps = {
  current: Thread
  main: Thread
  threads: Thread[]
  visit: Visit
  search: ()=>void
  agentName: string
}

export function ThreadList({current,main,threads, visit, search, agentName}:ThreadsProps) {
  const {chat,run} = useSession()
  const [collapsed, setCollapsed] = useState(false)
  const [roomsCollapsed, setRoomsCollapsed] = useState(false)
  const [creating, setCreating] = useState(false)
  const [menu,setMenu] = useState<{anchor:HTMLButtonElement; thread?: Thread}>()
  const [editing, edit] = useState<Thread>()
  const [archived, showArchived] = useState(false)
  const chosen = menu?.thread
  const active = threads.filter(t=>t!==main && !t.archived && !t.room)
  const rooms = threads.filter(t=>t.room && !t.archived)
  const archive = threads.filter(t => t.archived)

  function create(room?:RoomInput) {
    run(chat.create(room),id=>{
      if (room) {
        setCreating(false)
        setRoomsCollapsed(false)
      } else setCollapsed(false)
      visit(id)
    })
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
        <Icon name="room" size={17}/><span>{thread.title}</span>
        {thread.room.unread && <i className="room-unread" role="img" aria-label="未读"/>}
      </button>
    </div>
    return <div className="thread" key={thread.id} data-selected={thread.id===current.id}>
      <button className="thread-title" title={thread.title} onClick={()=>visit(thread.id)}>{thread.title}</button>
      {thread!==main && <button aria-label={thread.title+'的选项'} className="round thread-actions"
        onClick={e=>setMenu(menu ? undefined : {anchor:e.currentTarget,thread})}><Icon name="more" size={16}/></button>}
    </div>
  }

  return <aside className="thread-list" aria-label="聊天列表">
    <div className="thread-head">
      <button className="thread-search" onClick={search}><Icon name="search" size={18}/>搜索<Lens/></button>
      <button className="round" aria-label="聊天选项" title="聊天选项与已归档" onClick={e=>setMenu(menu?undefined:{anchor:e.currentTarget})}><Icon name="more" size={16}/></button>
    </div>
    {row(main)}
    <div className="thread-heading">
      <button aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>旁聊
        <Icon name={collapsed?'chevronRight':'chevronDown'} size={14}/></button>
      <button className="round" title="新旁聊" aria-label="新旁聊" onClick={()=>create()}><Icon name="plus" size={16}/></button>
    </div>
    {!collapsed && <div className="thread-items">{active.map(row)}</div>}
    <div className="thread-heading room-heading">
      <button aria-expanded={!roomsCollapsed} onClick={()=>setRoomsCollapsed(!roomsCollapsed)}>Room
        <Icon name={roomsCollapsed?'chevronRight':'chevronDown'} size={14}/></button>
      <button className="round" title="新建 Room" aria-label="新建 Room" onClick={()=>setCreating(true)}><Icon name="plus" size={16}/></button>
    </div>
    {!roomsCollapsed && <div className="thread-items room-items">{rooms.map(row)}</div>}
    {creating && <RoomDialog agentName={agentName} close={()=>setCreating(false)} create={create}/>}
    {menu && <Popover anchor={menu.anchor} close={()=>setMenu(undefined)}>
      {chosen ? <>
        <button onClick={()=>{edit(chosen);setMenu(undefined)}}><Icon name="edit" size={17}/>重命名</button>
        <button onClick={()=>setArchive(chosen,true)}><Icon name="archive" size={17}/>归档聊天</button>
      </> : <>
        <button onClick={()=>{setMenu(undefined);create()}}><Icon name="plus" size={17}/>新旁聊</button>
        <button onClick={()=>{setMenu(undefined);showArchived(true)}}><Icon name="archive" size={17}/>已归档</button>
      </>}
    </Popover>}
    {editing && <Dialog close={()=>edit(undefined)} title="重命名旁聊">
      <form onSubmit={e=>{
        e.preventDefault()
        if (editing.title.trim()) {
          run(chat.rename(editing.id,editing.title.trim()),()=>edit(undefined))
        }
      }}>
        <input className="field" aria-label="旁聊名称" value={editing.title} autoFocus
          onChange={e=>edit({...editing,title:e.target.value})}/>
        <footer><button className="primary" disabled={!editing.title.trim()}>保存</button></footer>
      </form>
    </Dialog>}
    {archived && <Dialog title="已归档" close={()=>showArchived(false)}>
      {!archive.length && <p className="empty-note">暂无已归档的聊天</p>}
      {archive.map(t=><div className="archive-row" key={t.id}>
        <span>{t.room?'Room · ':''}{t.title}</span><button onClick={()=>{
          setArchive(t,false)
          if(t.room) setRoomsCollapsed(false)
          else setCollapsed(false)
        }}>{t.room?'恢复':'取消归档'}</button>
      </div>)}
    </Dialog>}
  </aside>
}
