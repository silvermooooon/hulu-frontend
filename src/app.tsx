import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useSession, useSnapshot } from './data/session'
import { useConversations } from './chat/conversations'
import { Chat } from './chat/chat'
import { reveal } from './chat/messages'
import { Rail, ThreadList, type Destination } from './workspace/navigation'
import type { Page } from './workspace/model'
import { Search } from './workspace/search'
import type { Agent } from './agent/model'
import { AgentPanel } from './agent/panel'
import { RoomPanel } from './rooms/panel'
import { FileView } from './files/files'
import type { ChatFile } from './files/model'
import { BrowserPanel } from './browser/panel'
import { WorkspacePage } from './workspace/pages'
import { useWork } from './work/useWork'
import { WorkDialog } from './work/work'
import { Preferences } from './workspace/preferences'
import { Dialog, Icon } from './ui'

export function App({logout}:{logout:()=>void}) {
  const {chat:chats,agent:agentData,settings,run} = useSession()
  const {profile:account} = useSnapshot(agentData)
  const {enterToSend,color} = useSnapshot(settings)
  const {current,main,threads,drafts} = useConversations()
  const work = useWork(threads)
  const browsing = current.messages.some(m=>m.browser?.phase==='working')
  const agent:Agent = {...account,status:browsing?'working':current.phase??account.status}
  const [panel,setPanel] = useState(false)
  const [drawer,setDrawer] = useState(false)
  const [workspace,setWorkspace] = useState<Page>('feed')
  const [inChat,setInChat] = useState(true)
  const [sideChat,setSideChat] = useState(false)
  const [recent,setRecent] = useState<string[]>([])
  const [modal,setModal] = useState<'search'|'settings'|'permissions'|'delete'>()
  const [opened,setOpened] = useState<string>()
  const [expanded,setExpanded] = useState(false)
  const [chatSize,setChatSize] = useState<number>()
  const [deleting,setDeleting] = useState('')
  const [notice,setNotice] = useState('')
  const timer = useRef<number>(undefined)
  const composer = useRef<HTMLTextAreaElement>(null)
  const openedMessage = current.messages.find(m=>m.id===opened)
  const file = openedMessage?.file
  const browser = openedMessage?.browser
  const split = !!(file || browser)
  const canEditFile = !current.room || openedMessage?.role==='user'
  const chat = inChat || split || panel
  const paired = sideChat && !chat
  const panelVisible = chat && panel && !split
  useEffect(()=>{
    setRecent(ids=>[current.id,...ids.filter(id=>id!==current.id)].slice(0,15))
  },[current.id])

  useEffect(()=>{
    document.documentElement.dataset.prefColor = color
    return ()=>{delete document.documentElement.dataset.prefColor}
  },[color])
  useEffect(()=>()=>window.clearTimeout(timer.current),[])

  function toast(text:string) {
    window.clearTimeout(timer.current)
    setNotice(text)
    timer.current=window.setTimeout(()=>setNotice(''),2000)
  }

  function closeDetail() {
    if (split && document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (browser?.phase==='manual') run(chats.controlBrowser(current.id,browser.id,'release'))
    setOpened(undefined)
    setExpanded(false)
  }

  function openDetail(id:string) {
    if (id!==opened) closeDetail()
    if (current.room || current.messages.find(m=>m.id===id)?.browser) setPanel(false)
    setOpened(id)
    setExpanded(false)
  }

  function visit(id:string, message?:string, keepPage=false) {
    if (message && !threads.some(t=>t.id===id && !t.archived)) return toast('原会话已归档或暂不可用')
    if (!keepPage) {
      setInChat(true)
      setSideChat(false)
    }
    setModal(undefined)
    setDrawer(false)
    closeDetail()
    setPanel(false)
    chats.select(id)
    // Wait for the incoming chat's first ResizeObserver scroll to finish.
    if (message) requestAnimationFrame(()=>requestAnimationFrame(()=>reveal(message,toast)))
  }

  function viewAttachment(id:string,message:string) {
    visit(id,message,true)
    setOpened(message)
  }

  function discuss(title:string,text:string,file?:ChatFile) {
    run(chats.create({title}),id=>{
      drafts.change(id,{text,files:file?[file]:[]})
      visit(id,undefined,true)
      if (!inChat) setSideChat(true)
      requestAnimationFrame(()=>composer.current?.focus())
    })
  }

  function navigate(key:Destination) {
    setDrawer(false)
    if (key==='settings' || key==='search') return setModal(key)
    closeDetail()
    setPanel(false)
    setSideChat(false)
    setInChat(key==='chat')
    if (key!=='chat') setWorkspace(key)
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
        else if (panel) setPanel(false)
        else setSideChat(false)
      }
    }
    window.addEventListener('keydown',keyboard)
    return ()=>window.removeEventListener('keydown',keyboard)
  },[modal,drawer,file,browser,panel])

  return <div className="app" data-split={split} data-browser={!!browser || paired} data-panel={panelVisible} data-drawer={drawer} data-wide={expanded} data-paired={paired}>
    <Rail active={inChat?'chat':workspace} navigate={navigate} pendingCount={work.pendingCount}/>
    <div className="work-area" hidden={!chat&&!paired} style={paired&&chatSize?{width:chatSize}:undefined}>
      {paired && <button className="round pair-return" aria-label="返回内容页" onClick={()=>setSideChat(false)}><Icon name="close" size={18}/></button>}
      {drawer && <button className="scrim" aria-label="收起聊天列表" onClick={()=>setDrawer(false)}/>}
      <ThreadList {...{current,main,threads}} agentName={account.name} visit={id=>visit(id,undefined,paired)} search={()=>setModal('search')}/>
      <div className="chat-wrap" style={split&&chatSize?{width:chatSize}:undefined}>
        <Chat key={current.id} input={composer} isMain={current===main} {...{agent,current,drafts,enterToSend,toast,panelVisible,work,split}}
          backToMain={(browser || paired) && !current.room && current!==main?()=>visit(main.id,undefined,paired):undefined}
          showThreads={()=>setDrawer(!drawer)} showPanel={()=>{closeDetail();setPanel(!panelVisible)}}
          openDetail={openDetail} remove={confirmRemove}/>
      </div>
      {split && <>
        <div className="resize" role="separator" aria-label={browser?'调整浏览器宽度':'调整文件宽度'} onPointerDown={resize}
          onDoubleClick={()=>setChatSize(undefined)}/>
        <div className="file-wrap">
          {browser && <BrowserPanel key={opened} session={browser} control={action=>run(chats.controlBrowser(current.id,browser.id,action))}
            close={closeDetail} toast={toast}/>}
          {file && <FileView key={opened} file={file} close={closeDetail} toast={toast}
            toggleChat={()=>{setExpanded(!expanded);return !expanded}}
            onEdit={canEditFile ? text=>run(chats.editFile(current.id,opened!,text)) : undefined}
            remove={canEditFile ? ()=>confirmRemove(opened!) : undefined}/>}
        </div>
      </>}
      {panelVisible && <aside className="agent-wrap">
        {current.room ? <RoomPanel key={current.id} current={current} agentName={account.name}
          close={()=>setPanel(false)} openFile={openDetail} locate={id=>visit(current.id,id)}
          archive={()=>run(chats.archive(current.id,true),()=>{visit(main.id);toast('Room 已归档')})}/>
          : <AgentPanel agent={agent} work={work} onLocate={visit} onDraft={discuss} onPermissions={()=>setModal('permissions')}
            close={()=>setPanel(false)} toast={toast}/>}
      </aside>}
    </div>
    {paired && <div className="resize" role="separator" aria-label="调整并排聊天宽度" onPointerDown={resize} onDoubleClick={()=>setChatSize(undefined)}/>}
    <div className="page-wrap" hidden={chat}>
      {workspace!=='spaces' && <button className="round pair-toggle" title={paired?'最大化':'打开并排聊天'}
        aria-label={paired?'最大化':'打开并排聊天'} aria-pressed={paired} onClick={()=>{setDrawer(false);setSideChat(!paired)}}>
        <Icon name="panel" size={21}/>
      </button>}
      <WorkspacePage page={workspace} work={work} threads={threads} visit={visit}
        openFile={viewAttachment} onDraft={discuss} toast={toast}/>
    </div>
    <WorkDialog work={work} visit={visit} threads={threads}/>
    {modal==='search' && <Search drafts={drafts} threads={threads} recent={recent} visit={visit}
      openFile={viewAttachment} close={()=>setModal(undefined)}/>}
    {(modal==='settings'||modal==='permissions') && <Preferences initialSection={modal==='permissions'?'permissions':undefined}
      close={()=>setModal(undefined)} logout={logout}/>}
    {modal==='delete' && <Dialog title={deleting===opened?'删除文件？':'删除消息？'} close={()=>setModal(undefined)}>
      <p>此操作只影响本次演示。</p>
      <footer><button onClick={()=>setModal(undefined)}>取消</button>
        <button className="primary destructive" onClick={()=>{
          if(deleting===opened) closeDetail()
          run(chats.remove(current.id,deleting),()=>{
            if (drafts.read(current.id).quote?.id===deleting) drafts.change(current.id,{quote:undefined})
            setModal(undefined)
          })
        }}>删除</button>
      </footer>
    </Dialog>}
    {notice && <div className="toast" role="status">{notice}</div>}
  </div>
}
