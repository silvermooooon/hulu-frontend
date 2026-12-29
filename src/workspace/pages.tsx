import { useState } from 'react'
import { Avatar } from '../agent/avatar'
import { attachmentRef, messageFile, type OpenAttachment, type StartDiscussion, type Thread } from '../chat/model'
import { Dialog, Icon } from '../ui'
import { useSelectionMark } from '../motion/selection'
import { Library as DefaultLibrary } from '../library/library'
import { WorkPage } from '../work/work'
import type { Work } from '../work/useWork'
import { useSession, useSnapshot } from '../data/session'
import { useFeatures } from '../features'
import { useExtensions } from '../extensions'
import { Goals, initialGoalView } from '../work/goals'
import type { Page, Visit, Idea, Post } from './model'
import './pages.css'

type WorkspaceProps = {
  page:Page
  work:Work
  threads:Thread[]
  visit:Visit
  openFile:OpenAttachment
  onDraft:StartDiscussion
  toast:(text:string)=>void
}

export function WorkspacePage({page,work,threads,visit,openFile,onDraft,toast}:WorkspaceProps) {
  const {goals} = useFeatures()
  const {libraryPage:Library=DefaultLibrary,workPage:CustomWorkPage} = useExtensions()
  const [view,setView] = useState(initialGoalView)
  if (page==='spaces') return <Library {...{threads,openFile,onDraft,toast}}/>
  if (page==='goals') {
    const goalView = goals && <Goals onDiscuss={onDraft} view={view} setView={setView}/>
    const content = <WorkPage work={work} goals={goalView}/>
    return CustomWorkPage
      ? <CustomWorkPage {...{work,threads,visit,toast}} goals={goalView}>{content}</CustomWorkPage>
      : content
  }
  return <section className="workspace-page" key={page} aria-label={page==='feed'?'Feed':'Ideas'}>
    <div className="wp-content">
      <h1>{page==='feed'?'Feed':'Ideas'}</h1>
      {page==='feed' ? <Feed {...{visit,openFile,onDraft,threads}}/> :
        <Ideas onDraft={onDraft}/>}
    </div>
  </section>
}

function Feed({visit,openFile,onDraft,threads}:Pick<WorkspaceProps,'visit'|'openFile'|'onDraft'|'threads'>) {
  const {sideChats} = useFeatures()
  const {workspace,agent} = useSession()
  const {posts,featured} = useSnapshot(workspace)
  const {profile} = useSnapshot(agent)
  const [post,select] = useState<Post>()
  const featuredThread = threads.find(t=>t.id===featured?.threadId && !t.archived)
  const message = featuredThread?.messages.find(m=>m.id===featured?.messageId)
  const file = messageFile(message,featured?.fileId)
  const room = threads.find(t=>t.id===post?.thread && !t.archived)
  return <div className="wp-feed">
    {!posts.length && !featuredThread && <p className="wp-empty">No updates yet</p>}
    {featured && featuredThread && <article>
      <Avatar status="idle" size={40}/>
      <div>
        <header><strong>{profile.name}</strong>{featuredThread.title}<time>{featured.date}</time></header>
        <p>{featured.text}</p>
        {message && file && <button className="wp-file" title="Preview chat attachment"
          onClick={()=>openFile(featured.threadId,featured.messageId,attachmentRef(featured.threadId,message,file).fileId)}>
          <Icon name="file" size={23}/><span>{file.name.replace(/\.md$/i,'')}<small>{file.name.endsWith('.md')?'Markdown':'Attachment'}</small></span><Icon name="chevronRight" size={16}/>
        </button>}
      </div>
    </article>}
    {posts.map(item=><article key={item.id}>
      <div className="wp-initial" aria-hidden="true" style={{background:item.color}}>{item.author[0]}</div>
      <div>
        <header><strong>{item.author}</strong>{item.area}<time>{item.date}</time></header>
        <button className="post-body" aria-haspopup="dialog" onClick={event=>{
          const selection = window.getSelection()
          if (event.target instanceof HTMLSpanElement && selection && !selection.isCollapsed && selection.containsNode(event.target,true)) return
          select(item)
        }}>
          <span>{item.text}</span><Icon name="chevronRight" size={16}/>
        </button>
      </div>
    </article>)}
    {post && <Dialog title={post.area+' · '+post.author} className="reading-dialog" close={()=>select(undefined)}>
      <time>{post.date}</time><p>{post.text}</p><p>{post.detail}</p>
      {(room || sideChats) && <footer>
        {room && <button onClick={()=>{select(undefined);visit(room.id,post.message)}}>View related discussion</button>}
        {sideChats && <button className="primary" onClick={()=>{
          select(undefined)
          onDraft(post.area+' · '+post.author+' post','I’d like to discuss this post by '+post.author+'.\n\n'+post.text+'\n'+post.detail)
        }}>Discuss in a side chat</button>}
      </footer>}
    </Dialog>}
  </div>
}

function Ideas({onDraft}:{onDraft:StartDiscussion}) {
  const {sideChats} = useFeatures()
  const {workspace,run} = useSession()
  const {ideas:entries} = useSnapshot(workspace)
  const [saved,filter] = useState(false)
  const selection = useSelectionMark()
  const [editing,edit] = useState<Idea>()
  const [draft,change] = useState<Omit<Idea,'id'>>()
  const visible = entries.filter(idea=>!saved || idea.marked)
  function start(idea?:Idea) {
    edit(idea)
    change(idea || {title:'',note:'',marked:false})
  }
  function save(discuss=false) {
    if (!draft) return
    const idea = {...draft,title:draft.title.trim(),note:draft.note.trim()}
    run(workspace.saveIdea(idea,editing?.id),()=>{
      if (!editing) filter(false)
      change(undefined)
      if (discuss) onDraft(idea.title,'Help me turn this idea into actionable steps.\n\n'+idea.title+'\n'+idea.note)
    })
  }
  return <>
    <div className="wp-actions">
      <div className="wp-filters" role="group" aria-label="Filter ideas">
        <button aria-pressed={!saved} onClick={()=>filter(false)}>{!saved && selection}All</button>
        <button aria-pressed={saved} onClick={()=>filter(true)}>{saved && selection}Saved</button>
      </div>
      <button className="wp-add" onClick={()=>start()}><Icon name="plus" size={16}/>New idea</button>
    </div>
    <div className="wp-ideas">
      {visible.map(item=><div className="wp-entry" key={item.id}>
        <button className="wp-mark" aria-pressed={item.marked} aria-label={(item.marked?'Remove saved idea: ':'Save idea: ')+item.title}
          onClick={()=>run(workspace.saveIdea({...item,marked:!item.marked},item.id))}>
          <Icon name="star" size={19}/>
        </button>
        <button className="idea-open" onClick={()=>start(item)}>
          <strong>{item.title}</strong>{item.note && <small>{item.note}</small>}
        </button>
      </div>)}
      {!visible.length && <p className="wp-empty">{saved?'No saved ideas yet':'No ideas yet'}</p>}
    </div>
    {draft && <Dialog title={editing?'Idea details':'New idea'} className="reading-dialog" close={()=>change(undefined)}>
      <label>Title<input autoFocus className="field" placeholder="What’s on your mind?" value={draft.title}
        onChange={e=>change({...draft,title:e.target.value})}/></label>
      <label>Notes<textarea className="field" rows={4} value={draft.note} onChange={e=>change({...draft,note:e.target.value})}/></label>
      <footer>
        {sideChats && <button disabled={!draft.title.trim()} onClick={()=>save(true)}>Discuss in a side chat</button>}
        <button className="primary" disabled={!draft.title.trim()} onClick={()=>save()}>Save</button>
      </footer>
    </Dialog>}
  </>
}
