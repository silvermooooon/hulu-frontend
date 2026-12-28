import { useCallback, useEffect, useRef, useState } from 'react'
import { useSession, useSnapshot } from './data/session'
import { useFeatures } from './features'
import { useExtensions } from './extensions'
import { threadEnabled, useConversations } from './chat/conversations'
import { Chat } from './chat/chat'
import { messageFile } from './chat/model'
import { attachmentActions } from './chat/attachmentActions'
import type { MessageTarget } from './chat/history'
import { destinationEnabled, Rail, ThreadList, type Destination } from './workspace/navigation'
import type { Page } from './workspace/model'
import { Search } from './workspace/search'
import type { Agent } from './agent/model'
import { AgentPanel as DefaultAgentPanel } from './agent/panel'
import { hasAgent, personalAgentName, type Member } from './rooms/model'
import { RoomPanel } from './rooms/panel'
import { RoomDialog } from './rooms/form'
import { useWorkMode, type DetailTarget, type WorkMode, type WorkPanel } from './workspace/workMode'
import { WorkHeader } from './workspace/workHeader'
import { exitPane, SlidingPane } from './motion/pane'
import { FileView as DefaultFileView } from './files/files'
import type { ChatFile } from './files/model'
import { BrowserPanel as DefaultBrowserPanel } from './browser/panel'
import { useBrowserControl } from './browser/useBrowserControl'
import { WorkspacePage } from './workspace/pages'
import { useWork } from './work/useWork'
import { WorkDialog } from './work/work'
import { Preferences } from './workspace/preferences'
import { Dialog, Icon, SplitHandle } from './ui'

export function App({logout,beforeLogout}:{logout:()=>void; beforeLogout?:()=>Promise<void>|void}) {
  const features = useFeatures()
  const {agentPanel:AgentPanel=DefaultAgentPanel, fileViewer:FileView=DefaultFileView,
    browserPanel:BrowserPanel=DefaultBrowserPanel, recentWork:RecentWork} = useExtensions()
  const {chat:chats,agent:agentData,directory,settings,run} = useSession()
  const [signingOut,setSigningOut] = useState(false)
  const {profile:account} = useSnapshot(agentData)
  const {enterToSend,color,teamColor} = useSnapshot(settings)
  const {current,main,threads,indexed,drafts} = useConversations()
  const browserControl = useBrowserControl(current.id)
  const work = useWork(indexed)
  const browsing = current.messages.some(m=>m.browser?.phase==='working')
  const agent:Agent = {...account,status:browsing?'working':current.phase??account.status}
  const [panel,setPanel] = useState<WorkPanel>()
  const [drawer,setDrawer] = useState(false)
  const [page,setWorkspace] = useState<Page>()
  const [showChat,setInChat] = useState(true)
  const [sideChat,setSideChat] = useState(false)
  const [recent,setRecent] = useState([current.id])
  const [modal,setModal] = useState<'search'|'settings'|'permissions'|'delete'|'room'>()
  const [opened,setOpened] = useState<DetailTarget>()
  const [jump,setJump] = useState<MessageTarget>()
  const [expanded,setExpanded] = useState(false)
  const [chatSize,setChatSize] = useState<number>()
  const [deleting,setDeleting] = useState<{id:string; removeFile?:()=>Promise<void>}>()
  const [notice,setNotice] = useState<{text:string; placement?:'work'}>()
  const timer = useRef<number>(undefined)
  const composer = useRef<HTMLTextAreaElement>(null)
  const workMode = current.room?'team':'personal'
  const modeColor = current.room ? teamColor ?? 'Default' : color
  const openedMessage = opened && current.messages.find(m=>m.id===opened.messageId)
  const file = opened?.browser ? undefined : messageFile(openedMessage,opened?.fileId)
  const browser = opened?.browser ? openedMessage?.browser : undefined
  const split = !!(file || browser)
  const lastPlace = useWorkMode(workMode,modeColor,{id:current.id,opened:split ? opened : undefined,expanded})
  const {edit,remove} = attachmentActions(chats,current,openedMessage,file)
  const workspace = page && destinationEnabled(page,features) ? page : undefined
  const inChat = showChat || !workspace
  const chat = inChat || split || !!panel || (!!jump && opened?.messageId===jump.messageId)
  const paired = features.sideChats && sideChat && !chat
  const panelVisible = !!panel && !split
  const approval = work.items.filter(item=>item.fromCard && item.kind==='approval')
    .find(item=>item.threadId===current.id && !item.result)
  useEffect(()=>{
    setRecent(ids=>ids[0]===current.id ? ids : [current.id,...ids.filter(id=>id!==current.id)].slice(0,15))
  },[current.id])

  useEffect(()=>()=>window.clearTimeout(timer.current),[])

  const toast = useCallback((text:string,placement?:'work')=>{
    window.clearTimeout(timer.current)
    setNotice({text,placement})
    timer.current=window.setTimeout(()=>setNotice(undefined),2000)
  },[])

  const closeDetail = useCallback((animate=false)=>{
    const focused = document.activeElement
    if (split && focused instanceof HTMLElement && focused.closest('.file-wrap')) focused.blur()
    if (browser?.phase==='manual') browserControl.send(browser.id,'release')
    const hide = ()=>{
      setJump(undefined)
      setOpened(undefined)
      setExpanded(false)
    }
    if (animate) exitPane(hide)
    else hide()
  },[split,browser,browserControl])

  const dismissDetail = useCallback(()=>closeDetail(!expanded && !panel),[closeDetail,expanded,panel])
  const dismissPanel = useCallback(()=>exitPane(()=>setPanel(undefined)),[])

  const inRoom = !!current.room
  const openDetail = useCallback((id:string,isBrowser=false,fileId?:string)=>{
    if (id!==opened?.messageId || fileId!==opened.fileId) closeDetail()
    if (inRoom || isBrowser) setPanel(undefined)
    setOpened({messageId:id,fileId,browser:isBrowser})
    setExpanded(false)
  },[opened,closeDetail,inRoom])

  function visit(id:string, message?:string, keepPage=false) {
    // A create callback can run before React has rendered the new thread.
    const state = chats.getSnapshot()
    const target = state.threads.find(t=>t.id===id)
    if (!target || target.archived || !threadEnabled(target,state.mainId,features)) {
      toast('The original conversation is archived or unavailable.')
      return false
    }
    if (!keepPage) {
      setInChat(true)
      setSideChat(false)
    }
    setModal(undefined)
    setDrawer(false)
    closeDetail()
    setPanel(undefined)
    setJump(message ? {threadId:id,messageId:message} : undefined)
    chats.select(id)
    return true
  }

  function togglePanel(next:WorkPanel) {
    setDrawer(false)
    closeDetail()
    if (panelVisible && panel===next) dismissPanel()
    else setPanel(next)
  }

  function switchMode(next:WorkMode) {
    const place = lastPlace(next,threads,main)
    if (!place) return setModal('room')
    visit(place.id)
    if (panelVisible) return setPanel('agent')
    setOpened(place.opened)
    setExpanded(place.expanded)
  }

  function announceAgentJoin(members:Member[], previous:Member[] = []) {
    if (hasAgent(members,directory.selfId) && !hasAgent(previous,directory.selfId)) toast(account.name+' joined the room.')
  }

  function viewAttachment(id:string,messageId:string,fileId?:string) {
    if (visit(id,messageId,true)) setOpened({messageId,fileId})
  }

  function clearJump(found:boolean) {
    if (opened && opened.messageId===jump?.messageId && (!found || !file)) {
      setOpened(undefined)
      if (found) toast('This file is unavailable.')
    }
    setJump(undefined)
  }

  function discuss(title:string,text:string,file?:ChatFile) {
    if (!features.sideChats) return
    run(chats.create({title}),id=>{
      drafts.change(id,{text,files:file?[file]:[]})
      visit(id,undefined,true)
      if (!inChat) setSideChat(true)
      requestAnimationFrame(()=>composer.current?.focus())
    })
  }

  // A work item can share the main conversation without creating a separate thread.
  function followUp(text:string) {
    const draft = drafts.read(main.id)
    drafts.change(main.id,{text:draft.text ? draft.text+'\n\n'+text : text})
    visit(main.id)
    requestAnimationFrame(()=>composer.current?.focus())
  }

  function requestLogout() {
    if (!beforeLogout) return logout()
    setSigningOut(true)
    run(Promise.resolve().then(beforeLogout).finally(()=>setSigningOut(false)),logout)
  }

  function navigate(key:Destination) {
    setDrawer(false)
    if (key==='settings' || key==='search') return setModal(key)
    closeDetail()
    setPanel(undefined)
    setSideChat(false)
    setInChat(key==='chat')
    if (key!=='chat') setWorkspace(key)
  }

  const confirmRemove = useCallback((id:string,removeFile?:()=>Promise<void>)=>{
    setDeleting({id,removeFile})
    setModal('delete')
  },[])

  useEffect(()=>{
    function keyboard(e:KeyboardEvent) {
      if (modal || e.defaultPrevented || document.querySelector('dialog[open]')) return
      if (features.search && (e.metaKey||e.ctrlKey)&&e.key==='k') {
        e.preventDefault()
        setModal('search')
      }
      if(e.key==='Escape'){
        if(drawer) setDrawer(false)
        else if (split) dismissDetail()
        else if (panel) dismissPanel()
        else setSideChat(false)
      }
    }
    window.addEventListener('keydown',keyboard)
    return ()=>window.removeEventListener('keydown',keyboard)
  },[modal,drawer,split,panel,dismissDetail,dismissPanel,features.search])

  const header = <WorkHeader agent={agent} thread={chat || paired ? current : undefined} needsApproval={!!approval}
    panel={panelVisible ? panel : undefined} togglePanel={togglePanel} drawer={drawer} showThreads={()=>setDrawer(!drawer)}
    mode={workMode} unread={threads.some(t=>!t.archived && t.room?.unread)} select={switchMode}
    resume={!inChat ? ()=>navigate('chat') : undefined}/>

  return <div className="app" data-split={split} data-browser={!!browser || paired} data-panel={panelVisible} data-drawer={drawer} data-wide={expanded} data-paired={paired}>
    <Rail active={inChat?'chat':workspace} navigate={navigate} pendingCount={work.pendingCount}/>
    <div className="work-area" hidden={!chat&&!paired} style={paired?{width:chatSize}:undefined}>
      {paired && <button className="round pair-return" aria-label="Return to content" onClick={()=>setSideChat(false)}><Icon name="close" size={18}/></button>}
      {drawer && <button className="scrim" aria-label="Close chat list" onClick={()=>setDrawer(false)}/>}
      <ThreadList {...{current,main,threads}} createRoom={()=>setModal('room')}
        visit={id=>visit(id,undefined,paired)} search={()=>setModal('search')}>
        {!current.room && !features.sideChats && RecentWork &&
          <RecentWork {...{work,main,visit,followUp}} close={()=>setDrawer(false)}/>}
      </ThreadList>
      <SlidingPane className="chat-wrap" style={split?{width:chatSize}:undefined}
        layout={!chat || expanded ? undefined : split ? 'split' : panelVisible ? 'side' : 'full'}>
        {(chat || paired) && header}
        <Chat key={current.id} input={composer} isMain={current===main} {...{agent,current,drafts,enterToSend,toast,panelVisible,work,approval,split}}
          jump={jump?.threadId===current.id ? jump : undefined} clearJump={clearJump}
          backToMain={(browser || paired) && !current.room && current!==main?()=>visit(main.id,undefined,paired):undefined}
          openDetail={openDetail} remove={confirmRemove}/>
      </SlidingPane>
      {split && <>
        <SplitHandle label={browser?'Resize browser pane':'Resize file pane'} onResize={setChatSize}/>
        <div className="file-wrap" key={current.id}>
          {browser && <BrowserPanel key={browser.id} session={browser} agentName={agent.name} control={browserControl}
            close={dismissDetail} toast={toast}/>}
          {file && opened && <FileView key={JSON.stringify([opened.messageId,file.id])} file={file} close={dismissDetail} toast={toast}
            toggleChat={()=>{setExpanded(!expanded);return !expanded}}
            onEdit={edit ? text=>run(edit(text)) : undefined}
            remove={remove && features.messageDelete ? ()=>confirmRemove(opened.messageId,remove) : undefined}/>}
        </div>
      </>}
      {panelVisible && <aside className="agent-wrap">
        {panel==='room' && current.room ? <RoomPanel key={current.id} current={indexed.find(t=>t.id===current.id)!} agentName={account.name}
          close={dismissPanel} openFile={(id,fileId)=>viewAttachment(current.id,id,fileId)} locate={id=>visit(current.id,id)} onMembersSaved={announceAgentJoin}
          archive={()=>run(chats.archive(current.id,true),()=>{
            const next = threads.find(t=>t.room && !t.archived && t.id!==current.id)
            visit(next?.id ?? main.id)
            toast('Room archived.')
          })}/>
          : <AgentPanel agent={current.room ? {...agent,name:personalAgentName(directory,agent.name)} : agent}
            work={work} threads={indexed} onLocate={visit} onDraft={discuss} onPermissions={()=>setModal('permissions')}
            close={dismissPanel} toast={toast}/>}
      </aside>}
    </div>
    {paired && <SplitHandle label="Resize side chat pane" onResize={setChatSize}/>}
    <div className="page-wrap" hidden={chat}>
      {!chat && !paired && header}
      {workspace && workspace!=='spaces' && features.sideChats && <button className="round pair-toggle" title={paired?'Expand':'Open side chat'}
        aria-label={paired?'Expand':'Open side chat'} aria-pressed={paired} onClick={()=>{setDrawer(false);setSideChat(!paired)}}>
        <Icon name="panel" size={21}/>
      </button>}
      {workspace && <WorkspacePage page={workspace} work={work} threads={indexed} visit={visit}
        openFile={viewAttachment} onDraft={discuss} toast={toast}/>}
    </div>
    {features.rooms && modal==='room' && <RoomDialog agentName={account.name} close={()=>setModal(undefined)}
      create={room=>run(chats.create(room),id=>{
        visit(id,undefined,paired)
        announceAgentJoin(room.members)
      })}/>}
    <WorkDialog {...{work,visit,followUp}} threads={indexed} toast={text=>toast(text,'work')}/>
    {features.search && modal==='search' && <Search drafts={drafts} threads={indexed} recent={recent} visit={visit}
      openFile={viewAttachment} close={()=>setModal(undefined)}/>}
    {(modal==='settings'||(features.simulatedPermissions && modal==='permissions')) && <Preferences mode={workMode} color={modeColor} initialSection={modal==='permissions'?'permissions':undefined}
      close={()=>setModal(undefined)} logout={requestLogout} signingOut={signingOut}/>}
    {features.messageDelete && modal==='delete' && deleting && <Dialog title={deleting.removeFile?'Delete file?':'Delete message?'} close={()=>setModal(undefined)}>
      <p>{deleting.removeFile
        ? 'This removes only the selected attachment. The message text and any other attachments will stay.'
        : 'This removes the message and all its attachments from this conversation.'}</p>
      <footer><button onClick={()=>setModal(undefined)}>Cancel</button>
        <button className="primary destructive" onClick={()=>{
          const {id,removeFile} = deleting
          run(removeFile ? removeFile() : chats.remove(current.id,id),()=>{
            if (id===opened?.messageId) closeDetail()
            const remaining = chats.getSnapshot().threads.find(t=>t.id===current.id)?.messages.some(m=>m.id===id)
            if (!remaining && drafts.read(current.id).quote?.id===id) drafts.change(current.id,{quote:undefined})
            setModal(undefined)
          })
        }}>Delete</button>
      </footer>
    </Dialog>}
    {notice && <div className="toast" role="status" data-placement={notice.placement}>{notice.text}</div>}
  </div>
}
