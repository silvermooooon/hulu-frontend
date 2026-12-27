import { useState } from 'react'
import { Avatar } from '../agent/avatar'
import type { StartDiscussion, Thread } from '../chat/model'
import { Dialog, Icon } from '../ui'
import { useSelectionMark } from '../motion/selection'
import { Library } from '../library/library'
import { WorkPage } from '../work/work'
import type { Work } from '../work/useWork'
import { useSession, useSnapshot } from '../data/session'
import { Goals, initialGoalView } from '../work/goals'
import type { Page, Visit, Idea, Post } from './model'
import './pages.css'

type WorkspaceProps = {
  page:Page
  work:Work
  threads:Thread[]
  visit:Visit
  openFile:(threadId:string,messageId:string)=>void
  onDraft:StartDiscussion
  toast:(text:string)=>void
}

export function WorkspacePage({page,work,threads,visit,openFile,onDraft,toast}:WorkspaceProps) {
  const [view,setView] = useState(initialGoalView)
  if (page==='spaces') return <Library {...{threads,openFile,onDraft,toast}}/>
  if (page==='goals') return <WorkPage work={work} goals={<Goals onDiscuss={onDraft} view={view} setView={setView}/>}/>
  return <section className="workspace-page" key={page} aria-label={page==='feed'?'动态':'点子'}>
    <div className="wp-content">
      <h1>{page==='feed'?'动态':'点子'}</h1>
      {page==='feed' ? <Feed {...{visit,openFile,onDraft,threads}}/> :
        <Ideas onDraft={onDraft}/>}
    </div>
  </section>
}

function Feed({visit,openFile,onDraft,threads}:Pick<WorkspaceProps,'visit'|'openFile'|'onDraft'|'threads'>) {
  const {workspace,agent} = useSession()
  const {posts,featured} = useSnapshot(workspace)
  const {profile} = useSnapshot(agent)
  const [post,select] = useState<Post>()
  const featuredThread = threads.find(t=>t.id===featured?.threadId && !t.archived)
  const file = featuredThread?.messages.find(m=>m.id===featured?.messageId)?.file
  const room = threads.find(t=>t.id===post?.thread && !t.archived)
  return <div className="wp-feed">
    {featured && featuredThread && <article>
      <Avatar status="idle" size={40}/>
      <div>
        <header><strong>{profile.name}</strong>{featuredThread.title}<time>{featured.date}</time></header>
        <p>{featured.text}</p>
        {file && <button className="wp-file" onClick={()=>openFile(featured.threadId,featured.messageId)} title="预览聊天附件">
          <Icon name="file" size={23}/><span>{file.name.replace(/\.md$/i,'')}<small>{file.name.endsWith('.md')?'Markdown':'附件'}</small></span><Icon name="chevronRight" size={16}/>
        </button>}
      </div>
    </article>}
    {posts.map(item=><article key={item.id}>
      <div className="wp-initial" style={{background:item.color}}>{item.author[0]}</div>
      <div>
        <header><strong>{item.author}</strong>{item.area}<time>{item.date}</time></header>
        <button className="post-body" onClick={()=>select(item)}><p>{item.text}</p></button>
        <button className="post-more" onClick={()=>select(item)}>查看全文<Icon name="chevronRight" size={13}/></button>
      </div>
    </article>)}
    {post && <Dialog title={post.area+' · '+post.author} className="reading-dialog" close={()=>select(undefined)}>
      <time>{post.date}</time><p>{post.text}</p><p>{post.detail}</p>
      <footer>
        {room && <button onClick={()=>{select(undefined);visit(room.id,post.message)}}>查看相关讨论</button>}
        <button className="primary" onClick={()=>{
          select(undefined)
          onDraft(post.area+' · '+post.author+'的动态','我想聊聊'+post.author+'的这条动态。\n\n'+post.text+'\n'+post.detail)
        }}>在旁聊中讨论</button>
      </footer>
    </Dialog>}
  </div>
}

function Ideas({onDraft}:{onDraft:StartDiscussion}) {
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
  return <>
    <div className="wp-actions">
      <div className="wp-filters" role="group" aria-label="分类筛选">
        <button aria-pressed={!saved} onClick={()=>filter(false)}>{!saved && selection}全部</button>
        <button aria-pressed={saved} onClick={()=>filter(true)}>{saved && selection}已收藏</button>
      </div>
      <button className="wp-add" onClick={()=>start()}><Icon name="plus" size={16}/>记下点子</button>
    </div>
    <div className="wp-ideas">
      {visible.map(item=><div className="wp-entry" key={item.id}>
        <button className="wp-mark" aria-pressed={item.marked} aria-label={(item.marked?'取消收藏':'收藏')+item.title}
          onClick={()=>run(workspace.saveIdea({...item,marked:!item.marked},item.id))}>
          <Icon name="star" size={19}/>
        </button>
        <button className="idea-open" onClick={()=>start(item)}>
          <strong>{item.title}</strong>{item.note && <small>{item.note}</small>}
        </button>
      </div>)}
      {!visible.length && <p className="wp-empty">暂无收藏的点子</p>}
    </div>
    {draft && <Dialog title={editing?'点子详情':'记下点子'} className="reading-dialog" close={()=>change(undefined)}>
      <label>标题<input autoFocus className="field" placeholder="记下刚刚想到的事" value={draft.title}
        onChange={e=>change({...draft,title:e.target.value})}/></label>
      <label>说明<textarea className="field" rows={4} value={draft.note} onChange={e=>change({...draft,note:e.target.value})}/></label>
      <footer>{['保存','在旁聊中讨论'].map(action=><button key={action} disabled={!draft.title.trim()}
        className={action==='保存'?'':'primary'} onClick={()=>{
          const idea = {...draft,title:draft.title.trim(),note:draft.note.trim()}
          run(workspace.saveIdea(idea,editing?.id),()=>{
            if (!editing) filter(false)
            change(undefined)
            if (action!=='保存') onDraft(idea.title,'帮我把这个点子展开成可执行的步骤。\n\n'+idea.title+'\n'+idea.note)
          })
        }}>{action}</button>)}</footer>
    </Dialog>}
  </>
}
