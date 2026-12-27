import { useEffect, useRef, useState } from 'react'
import type { StartDiscussion, Thread } from '../chat/model'
import { Markdown } from '../files/markdown'
import { Dialog, Icon, Popover } from '../ui'
import { useSession, useSnapshot } from '../data/session'
import { downloadFile } from '../files/model'
import { asFile, attachments, itemRef, libraryKey, type LibraryItem, type Resource, type Section } from './model'
import './library.css'

type Props = {
  threads: Thread[]
  openFile: (threadId:string,messageId:string)=>void
  onDraft: StartDiscussion
  toast: (text:string)=>void
}

const symbols = {
  空间: <><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></>,
  文档: <><rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 8h8m-8 4h8m-8 4h5"/></>,
  图片: <><rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 18 5-4 3 2 6-6 5 5"/></>,
  视频: <><rect x="2" y="3" width="20" height="18" rx="4"/><path d="m10 8 6 4-6 4Z"/></>,
  播客: <path d="M2 10v4m5-9v14m5-17v20m5-16v12m5-8v4"/>,
  系统文件: <path d="M2 7V5a2 2 0 0 1 2-2h5l3 4h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7h20"/>,
  排序: <path d="M3 6h18M3 12h13M3 18h8"/>,
  置顶: <path d="M8 3h8m-7 0v7l-4 4v2h14v-2l-4-4V3m-3 13v6"/>,
}

function Mark({kind}:{kind:keyof typeof symbols}) {
  return <svg className="lib-mark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {symbols[kind]}
  </svg>
}

const itemKey = (item:LibraryItem)=>libraryKey(itemRef(item))
const sections:Section[] = ['空间','文档','图片','视频','播客','系统文件']
const orders = ['上次打开','上次修改','创建时间'] as const

export function Library({threads,openFile,onDraft,toast}:Props) {
  const {library,run} = useSession()
  const data = useSnapshot(library)
  const [section,setSection] = useState<Section>('空间')
  const [query,setQuery] = useState('')
  const [group,setGroup] = useState('全部')
  const [order,setOrder] = useState<typeof orders[number]>('上次打开')
  const [path,navigate] = useState<string[]>([])
  const [menu,setMenu] = useState<{anchor:HTMLElement;item?:LibraryItem}>()
  const [selection,select] = useState<string[]>()
  const [deleting,setDeleting] = useState<string[]>()
  const [create,setCreate] = useState<'空间'|'文档'>()
  const main = useRef<HTMLElement>(null)
  const active = data.items.find(item=>item.id===path.at(-1))
  const files = attachments(threads)
  const all:LibraryItem[] = [...files,...data.items]
  const key = query.trim().toLocaleLowerCase()
  const visible = all.filter(item=>{
    if (active) return item.parent===active.id
    if (key) return [item.name,item.group,item.body].some(v=>v?.toLocaleLowerCase().includes(key))
    if (section==='系统文件') return !!item.source
    return item.kind===section && (section!=='空间' || group==='全部' || item.group===group)
  })
  const byKey = new Map(visible.map(item=>[itemKey(item),item]))
  const recentKeys = new Set(data.recent.map(libraryKey))
  const pinnedKeys = new Set(data.pinned.map(libraryKey))
  const recent = [...Array.from(recentKeys).flatMap(key=>byKey.get(key)??[]),
    ...visible.filter(item=>item.source && !recentKeys.has(itemKey(item)))]
  const sorted = order==='上次打开' ? [...recent,...visible.filter(item=>!item.source && !recentKeys.has(itemKey(item)))]
    : visible.sort((a,b)=>order==='创建时间'?b.created-a.created:b.modified-a.modified)
  const pinned = sorted.filter(item=>pinnedKeys.has(itemKey(item)))
  const available = visible.filter(item=>!item.source).map(item=>item.id)
  const title = active?.name || (key?'搜索结果':section)
  const kind = active?'文档':section
  const overview = !active && !key && (section==='空间' || section==='文档')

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
    if (item.source) openFile(item.source.threadId,item.source.messageId)
    else navigate([...path,item.id])
  }
  function pin(item:LibraryItem) {
    run(library.pin(itemRef(item),!pinnedKeys.has(itemKey(item))))
  }
  function remove(ids:string[]) {
    run(library.remove(ids),()=>{
      setDeleting(undefined)
      select(undefined)
      toast('已从本次演示中删除')
    })
  }
  function createItem(name:string,body:string,category:string) {
    run(library.create({kind:create!,name,body,group:create==='空间'?category:'我',parent:active?.id}),item=>{
      setGroup('全部')
      setCreate(undefined)
      navigate([...path,item.id])
    })
  }
  function download(item:LibraryItem) {
    downloadFile(asFile(item,data.items))
  }
  function row(item:LibraryItem,preview=false) {
    const checked = !item.source && selection?.includes(item.id)
    const isPinned = pinnedKeys.has(itemKey(item))
    const parent = data.items.find(s=>s.id===item.parent)
    return <article className={preview?'lib-tile':'lib-row'} key={itemKey(item)} data-checked={checked}>
      <button className="lib-open" onClick={()=>visit(item)} aria-pressed={selection?!!checked:undefined}
        aria-label={item.name} title={item.name} disabled={!!selection && !!item.source}>
        {preview?<Preview item={item} docs={data.items.filter(d=>d.parent===item.id)}/>:<Mark kind={item.kind}/>}
        <span className="lib-label">
          <strong>{isPinned && <Mark kind="置顶"/>}{item.name}</strong>
          <small>{parent && parent.name+' · '}{item.group}</small>
        </span>
        {!preview && <time>{item.date}</time>}
      </button>
      {selection ? !item.source && <span className="lib-check">{checked && <Icon name="check" size={15}/>}</span> :
        <button className="round" aria-label={item.name+'的更多选项'} onClick={event=>setMenu({anchor:event.currentTarget,item})}><Icon name="more" size={17}/></button>}
    </article>
  }

  return <section className="library" aria-label="资源库">
    <aside className="lib-side">
      <label>
        <Icon name="search" size={17}/>
        <input type="search" placeholder="搜索" value={query} aria-label="搜索资源库" onChange={e=>{setQuery(e.target.value);select(undefined);navigate([])}}/>
      </label>
      <nav aria-label="资源库导航">
        {sections.map(name=><div key={name}>
          {name==='空间' && <h3>文件</h3>}
          {name==='图片' && <h3>影音内容</h3>}
          <button aria-current={!key && name===section?'page':undefined} onClick={()=>{
            setSection(name);setQuery('');setGroup('全部');navigate([]);select(undefined)
          }}><Mark kind={name}/>{name}</button>
        </div>)}
      </nav>
    </aside>
    <main ref={main} className="lib-main">
      <div className="lib-content" key={active?.id ?? section}>
        {active && !selection && <button className="lib-back" onClick={()=>navigate(path.slice(0,-1))}>
          <Icon name="back" size={17}/>返回{data.items.find(item=>item.id===path.at(-2))?.name || (key?'搜索结果':section+'列表')}
        </button>}
        <header>
          <h1>{selection?'已选'+selection.length+'项':title}</h1>
          <div className="lib-tools">
            {selection ? <>
              <button className="danger" disabled={!selection.length} onClick={()=>setDeleting(selection)}>删除</button>
              <button onClick={()=>select(selection.length===available.length?[]:available)}>{selection.length===available.length?'取消全选':'全选'}</button>
              <button aria-label="退出选择" onClick={()=>select(undefined)}><Icon name="close" size={17}/></button>
            </> : <>
              {active && <>
                <button aria-label="下载" title="下载" onClick={()=>download(active)}><Icon name="download" size={17}/></button>
                <button onClick={()=>onDraft(active.name,'请根据「'+active.name+'」整理要点和接下来的行动。',asFile(active,data.items))}><Icon name="chat" size={16}/>带入旁聊</button>
              </>}
              {active?.kind!=='文档' && <>
                {!active && !!available.length && <button onClick={()=>select([])}>选择</button>}
                {!active && !!visible.length && <button aria-label={'对'+title+'进行排序'} title={'排序 · '+order} onClick={e=>setMenu({anchor:e.currentTarget})}><Mark kind="排序"/></button>}
                {(!key || active) && (kind==='空间' || kind==='文档') && <button className="lib-create" onClick={()=>setCreate(kind)}>
                  <Icon name="plus" size={15}/>创建{kind}
                </button>}
              </>}
            </>}
          </div>
        </header>
        {active?.kind==='文档' ? <section className="lib-reader">
          <p>{active.group} · {active.date}</p>
          <Markdown text={active.body!}/>
        </section> : <>
          {overview && !selection && <>
            {!!pinned.length && <><h2>已置顶</h2><div className="lib-grid">{pinned.map(item=>row(item,true))}</div></>}
            {!!recent.length && <><h2>最近</h2><div className="lib-grid">{recent.slice(0,4).map(item=>row(item,true))}</div></>}
            <div className="lib-categories"><h2>所有{section}</h2>
              {section==='空间' && ['全部','团队','项目'].map(label=><button key={label} aria-pressed={group===label} onClick={()=>setGroup(label)}>{label}</button>)}
            </div>
          </>}
          {selection && visible.some(item=>item.source) && <p className="lib-help">聊天附件仅可查看，不参与删除。</p>}
          {active && <p className="lib-help">{active.group} · {visible.length} 份文档</p>}
          {sorted.length ? <div className="lib-list">{sorted.map(item=>row(item))}</div> :
            <div className="lib-empty"><Mark kind={kind}/><strong>{key?'找不到结果':'暂无'+kind}</strong>
              <span>{key?'尝试其他名称或关键词':active?'创建第一份文档，开始整理这个空间。':'会话里的内容将在这里显示。'}</span>
            </div>}
        </>}
      </div>
    </main>
    {menu && <Popover anchor={menu.anchor} close={()=>setMenu(undefined)}>
      <div onClick={()=>setMenu(undefined)}>{menu.item ? <>
        <button onClick={()=>pin(menu.item!)}><Mark kind="置顶"/>{pinnedKeys.has(itemKey(menu.item))?'取消置顶':'置顶'}</button>
        <button onClick={()=>download(menu.item!)}><Icon name="download" size={17}/>下载</button>
        {!menu.item.source && <button className="danger" onClick={()=>setDeleting([menu.item!.id])}><Icon name="trash" size={17}/>删除</button>}
      </> : orders.map(name=><button key={name} aria-pressed={name===order} onClick={()=>setOrder(name)}>
        {name}{order===name && <Icon name="check" size={16}/>}
      </button>)}</div>
    </Popover>}
    {deleting && <Dialog title={'删除这 '+deleting.length+' 项内容？'} close={()=>setDeleting(undefined)}>
      <p>仅移除本次演示中的内容及其下的文档，聊天附件和本机文件不受影响。刷新后恢复原始示例。</p>
      <footer><button onClick={()=>setDeleting(undefined)}>取消</button><button className="primary destructive" onClick={()=>remove(deleting)}>删除</button></footer>
    </Dialog>}
    {create && <Create kind={create} close={()=>setCreate(undefined)} save={createItem}/>}
  </section>
}

function Create({kind,close,save}:{kind:string;close:()=>void;save:(name:string,body:string,category:string)=>void}) {
  const [name,setName] = useState('')
  const [body,setBody] = useState('')
  const [group,setGroup] = useState('团队')
  return <Dialog title={'创建'+kind} close={close} className="lib-dialog">
    <form onSubmit={event=>{event.preventDefault();save(name.trim(),body.trim(),group)}}>
      <label>{kind}名称<input className="field" required maxLength={70} value={name} onChange={e=>setName(e.target.value)}/></label>
      {kind==='空间'? <label>分类<select className="field" value={group} onChange={e=>setGroup(e.target.value)}><option>团队</option><option>项目</option></select></label>:
        <label>正文<textarea className="field" required rows={6} placeholder="支持 Markdown" value={body} onChange={e=>setBody(e.target.value)}/></label>}
      <footer><button type="button" onClick={close}>取消</button><button className="primary" disabled={!name.trim() || (kind==='文档' && !body.trim())}>创建</button></footer>
    </form>
  </Dialog>
}

function Preview({item,docs}:{item:LibraryItem;docs:Resource[]}) {
  if (item.source && (!item.body || item.name.endsWith('.rtf'))) return <span className="lib-preview"><Mark kind={item.kind}/></span>
  return <span className="lib-preview" style={{backgroundColor:item.color+'24'}}>
    <span className="lib-paper">
      <b style={{color:item.color}}>{item.kind==='空间' ? item.group+'空间':item.group}</b>
      <strong>{item.name}</strong>
      {item.kind==='空间' ? <>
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
        {docs.map(doc=><span key={doc.id} className="lib-excerpt">{doc.name}</span>)}
      </> : <span className="lib-excerpt">{item.body?.slice(0,150)}</span>}
    </span>
  </span>
}
