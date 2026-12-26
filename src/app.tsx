import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { useConversations } from './chat/conversations'
import { Chat } from './chat/chat'
import { reveal } from './chat/messages'
import { Rail, Search, ThreadList, type Destination } from './workspace/navigation'
import { type Agent } from './agent/avatar'
import { AgentPanel } from './agent/panel'
import { RoomPanel } from './rooms/panel'
import { FileView } from './files/files'
import { BrowserPanel } from './browser/panel'
import { WorkspacePage, type Page } from './workspace/pages'
import { useWork, WorkDialog } from './work/work'
import { Preferences, Login } from './workspace/preferences'
import { Dialog } from './ui'
import { Appearance } from './glass/appearance'
import './glass/theme.css'
import './glass/accessibility.css'

function App() {
  const [account,setAccount] = useState<Agent>({name:'Hulu',status:'idle'})
  const conversations = useConversations(account.name)
  const {threads,current,select,create,remove,patchMessage} = conversations
  const work = useWork(threads)
  const browsing = current.messages.some(m=>m.browser?.phase==='working')
  const agent:Agent = {...account,status:browsing?'working':current.phase??account.status}
  const [panel,setPanel] = useState(false)
  const [drawer,setDrawer] = useState(false)
  const [page,setPage] = useState<Page|'chat'>('chat')
  const [modal,setModal] = useState<'search'|'settings'|'login'|'delete'>()
  const [enterToSend,setEnterToSend] = useState(true)
  const [opened,setOpened] = useState<string>()
  const [expanded,setExpanded] = useState(false)
  const [chatSize,setChatSize] = useState<number>()
  const [deleting,setDeleting] = useState('')
  const [notice,setNotice] = useState('')
  const timer = useRef<number>(undefined)
  const openedMessage = current.messages.find(m=>m.id===opened)
  const file = openedMessage?.file
  const browser = openedMessage?.browser
  const split = !!(file || browser)
  const canEditFile = !current.room || openedMessage?.role==='user'
  const chat = page==='chat'
  const panelVisible = chat && panel && !split

  function toast(text:string) {
    window.clearTimeout(timer.current)
    setNotice(text)
    timer.current=window.setTimeout(()=>setNotice(''),2000)
  }

  function closeDetail() {
    if (split && document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (browser?.phase==='manual') patchMessage(opened!,{browser:{...browser,phase:'done'}})
    setOpened(undefined)
    setExpanded(false)
  }

  function openDetail(id:string) {
    if (id!==opened) closeDetail()
    if (current.room || current.messages.find(m=>m.id===id)?.browser) setPanel(false)
    setOpened(id)
    setExpanded(false)
  }

  function visit(id:string, message?:string) {
    setPage('chat')
    setModal(undefined)
    setDrawer(false)
    closeDetail()
    if (current.room || threads.find(t=>t.id===id)?.room) setPanel(false)
    select(id)
    // Wait for the incoming chat's first ResizeObserver scroll to finish.
    if (message) requestAnimationFrame(()=>requestAnimationFrame(()=>reveal(message,toast)))
  }

  function navigate(key:Destination) {
    setDrawer(false)
    if (key==='settings' || key==='search') return setModal(key)
    closeDetail()
    setPanel(false)
    setPage(key)
  }

  function confirmRemove(id:string) {
    setDeleting(id)
    setModal('delete')
  }

  function resize(event:PointerEvent<HTMLDivElement>) {
    const separator = event.currentTarget
    const start = separator.getBoundingClientRect().left - separator.previousElementSibling!.getBoundingClientRect().width
    separator.setPointerCapture(event.pointerId)
    separator.onpointermove = e=>setChatSize(e.clientX - start)
    separator.onlostpointercapture = ()=>{separator.onpointermove=null}
  }

  useEffect(()=>{
    function keyboard(e:KeyboardEvent) {
      if (modal || e.defaultPrevented || document.querySelector('dialog[open]')) return
      if ((e.metaKey||e.ctrlKey)&&e.key==='k') {
        e.preventDefault()
        setModal('search')
      }
      if(e.key==='Escape'){
        if(drawer) setDrawer(false)
        else if (split) closeDetail()
        else setPanel(false)
      }
    }
    window.addEventListener('keydown',keyboard)
    return ()=>window.removeEventListener('keydown',keyboard)
  },[modal,drawer,file,browser])

  if(modal==='login') return <Login login={()=>setModal(undefined)}/>
  return <div className="app" data-split={split} data-browser={!!browser} data-panel={panelVisible} data-drawer={drawer} data-wide={expanded}>
    <Rail active={page} navigate={navigate} pendingCount={work.pendingCount}/>
    <div className="work-area" hidden={!chat}>
      {drawer && <button className="scrim" aria-label="收起聊天列表" onClick={()=>setDrawer(false)}/>}
      <ThreadList conversations={conversations} agentName={account.name} visit={visit} search={()=>setModal('search')}
        create={room=>{
          closeDetail()
          setDrawer(false)
          if (current.room || room) setPanel(false)
          create(room)
        }}/>
      <div className="chat-wrap" style={split&&chatSize?{width:chatSize}:undefined}>
        <Chat key={current.id} {...{agent,conversations,enterToSend,toast,panelVisible,work,split}}
          backToMain={browser && current.id!=='main'?()=>visit('main'):undefined}
          showThreads={()=>setDrawer(!drawer)} showPanel={()=>{closeDetail();setPanel(!panelVisible)}}
          openDetail={openDetail} remove={confirmRemove}/>
      </div>
      {split && <>
        <div className="resize" role="separator" aria-label={browser?'调整浏览器宽度':'调整文件宽度'} onPointerDown={resize}
          onDoubleClick={()=>setChatSize(undefined)}/>
        <div className="file-wrap">
          {browser && <BrowserPanel key={opened} session={browser} change={value=>patchMessage(opened!,{browser:value})}
            close={closeDetail} toast={toast}/>}
          {file && <FileView key={opened} file={file} close={closeDetail} toast={toast}
            toggleChat={()=>{setExpanded(!expanded);return !expanded}}
            onEdit={canEditFile ? text=>patchMessage(opened!, {file:{...file,text}}) : undefined}
            remove={canEditFile ? ()=>confirmRemove(opened!) : undefined}/>}
        </div>
      </>}
      {panelVisible && <aside className="agent-wrap">
        {current.room ? <RoomPanel key={current.id} conversations={conversations} agentName={account.name}
          close={()=>setPanel(false)} openFile={openDetail} locate={id=>visit(current.id,id)}
          archive={()=>{conversations.archiveRoom();visit('main');toast('Room 已归档')}}/>
          : <AgentPanel agent={agent} changeAgent={patch=>setAccount({...account,...patch})} close={()=>setPanel(false)} toast={toast}/>}
      </aside>}
    </div>
    <div className="page-wrap" hidden={chat}>
      <WorkspacePage page={chat?'feed':page} work={work} openMain={()=>visit('main','sample')}/>
    </div>
    <WorkDialog work={work} visit={visit} threads={threads}/>
    {modal==='search' && <Search threads={threads} visit={visit} close={()=>setModal(undefined)}/>}
    {modal==='settings' && <Preferences close={()=>setModal(undefined)} enterToSend={enterToSend}
      setEnterToSend={setEnterToSend} logout={()=>{visit('main');setPanel(false);setModal('login')}}/>}
    {modal==='delete' && <Dialog title={deleting===opened?'删除文件？':'删除消息？'} close={()=>setModal(undefined)}>
      <p>此操作只影响本次演示。</p>
      <footer><button onClick={()=>setModal(undefined)}>取消</button>
        <button className="primary destructive" onClick={()=>{
          if(deleting===opened) closeDetail()
          remove(deleting)
          setModal(undefined)
        }}>删除</button>
      </footer>
    </Dialog>}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<Appearance><App/></Appearance>)
