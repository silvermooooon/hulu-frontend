import { useState, type ReactNode } from 'react'
import type { Thread } from '../chat/conversations'
import { Dialog, Icon } from '../ui'
import './work.css'

type WorkEntry = {
  id: string
  kind: 'task' | 'approval' | 'decision'
  title: string
  author?: string
  threadId?: string
  messageId?: string
  due?: string
  request?: string
  scope?: string
  choices?: { label: string; effect: string }[]
  result?: string
  note?: string
}

export type WorkItem = WorkEntry & {source:string}

const initialWork: WorkEntry[] = [
  {
    id:'small-screen', kind:'task', title:'复核小屏上的主按钮位置',
    author:'陈竹', threadId:'review', messageId:'responsive', due:'今天 16:00',
    request:'陈竹调整布局后，在小屏手机上打开欢迎页，确认无需滚动就能看到「创建任务」。',
  },
  {
    id:'interviews', kind:'task', title:'整理周五复测的访谈提纲',
    due:'明天 10:00',
    request:'列出首次创建任务的关键步骤，给每一步留出记录用时和用户原话的位置。',
  },
  {
    id:'share-notes', kind:'approval', title:'将《首屏体验走查.md》分享给项目组',
    author:'林清', threadId:'review', messageId:'walkthrough', due:'今天 17:00',
    request:'想在周五复测前，让项目组先读一下上轮走查的观察记录。',
    scope:'项目组内未加入 Room 的同事也将能查看文档。所有人仅可阅读，组外成员无法访问。',
  },
  {
    id:'queue-time', kind:'decision', title:'复测报告是否单列排队时间？',
    author:'徐舟', threadId:'evaluation', messageId:'latency', due:'明天 12:00',
    request:'两组模型将用同一批样本复测。报告会记录首字延迟和完整响应耗时，需要先统一排队时间的统计口径。',
    choices:[
      {label:'单列排队时间', effect:'另列排队时长，便于比较模型本身的速度。需要补采请求开始执行的时间。'},
      {label:'计入总耗时', effect:'沿用现有记录，直接反映用户等待时间。高峰期的排队会影响模型对比。'},
    ],
  },
]

const groups = [
  {kind:'task', pending:'我的待办', done:'已完成', label:'待办'},
  {kind:'approval', pending:'待我审批', done:'已审批', label:'审批'},
  {kind:'decision', pending:'待我决策', done:'已决策', label:'决策'},
] as const

export function useWork(threads:Thread[]) {
  const [entries, setItems] = useState(initialWork)
  const [id, open] = useState<string>()
  const items = entries.map(entry=>{
    const origin = threads.find(t=>t.id===entry.threadId)
    const source = origin ? [origin.title,entry.author].filter(Boolean).join(' · ') : '个人待办'
    return {...entry,source}
  })
  const active = items.find(item=>item.id===id)
  const pendingCount = items.filter(item=>!item.result).length

  function addTask(threadId:string, messageId:string, title:string, author?:string) {
    const task:WorkEntry = {id:threadId+'/'+messageId, kind:'task', threadId, messageId, title, author}
    setItems(list=>list.some(item=>item.threadId===threadId && item.messageId===messageId)
      ? list : [task,...list])
  }

  function resolve(item:WorkItem, result?:string, note?:string) {
    setItems(list=>list.map(entry=>entry.id===item.id ? {...entry,result,note:note?.trim()} : entry))
    open(undefined)
  }

  return {items, pendingCount, active, open, addTask, resolve}
}

type Work = ReturnType<typeof useWork>

export function WorkPage({work, goals}:{work:Work; goals:ReactNode}) {
  const [tab, select] = useState('待处理')
  const done = tab==='已处理'
  return <section className="workspace-page work-page" aria-label="我的事项">
    <div className="wp-content">
      <h1>我的事项</h1>
      <div className="work-tabs" role="group" aria-label="事项分类">
        {['待处理','已处理','目标'].map(name=>
          <button key={name} aria-pressed={name===tab} onClick={()=>select(name)}>{name}</button>)}
      </div>
      <div hidden={tab!=='目标'}>{goals}</div>
      {tab!=='目标' && groups.map(group=>{
        const rows = work.items.filter(item=>item.kind===group.kind && !!item.result===done)
        if (done && !rows.length) return null
        return <section className="work-group" data-kind={group.kind} key={group.kind}>
          <h2>{done ? group.done : group.pending}<span>{rows.length}</span></h2>
          {rows.length ? <div className="work-list">
            {rows.map(item=><WorkRow key={item.id} item={item} work={work}/>)}
          </div> : <p className="work-clear"><Icon name="check" size={15}/>暂无{group.label}事项</p>}
        </section>
      })}
      {done && work.pendingCount===work.items.length && <p className="wp-empty">暂无已处理的事项</p>}
    </div>
  </section>
}

function WorkRow({item, work}:{item:WorkItem; work:Work}) {
  const {result, kind, title, source, due} = item
  return <div className="work-row">
    {kind==='task' && <button className="work-mark" role="checkbox" aria-checked={!!result}
      aria-label={(result?'恢复待办':'标为完成')+' · '+title}
      onClick={()=>work.resolve(item,result ? undefined : '已完成')}>
      <span>{result && <Icon name="check" size={15}/>}</span>
    </button>}
    <button className="work-open" onClick={()=>work.open(item.id)}>
      {kind!=='task' && <span className="work-symbol">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {kind==='approval'
            ? <path d="M8 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M8 2h8v4H8zM8 13l3 3 5-6"/>
            : <path d="M12 21v-5a9 9 0 0 1 9-9m0 0-4-4m4 4-4 4M12 16a9 9 0 0 0-9-9m0 0 4-4M3 7l4 4"/>}
        </svg>
      </span>}
      <strong>{title}</strong>
      <span className="work-meta">{source}</span>
      {result ? <span className="work-result" data-rejected={result==='已驳回'}>{result}</span>
        : due && <span className="work-due"><Icon name="clock" size={14}/>{due}</span>}
      <Icon name="chevronRight" size={16}/>
    </button>
  </div>
}

type DetailProps = {work:Work; visit:(thread:string, message:string)=>void; threads:Thread[]}

export function WorkDialog(props:DetailProps) {
  const {active} = props.work
  return active && <WorkDetail key={active.id} {...props} item={active}/>
}

function WorkDetail({work, visit, threads, item}:DetailProps & {item:WorkItem}) {
  const [note, setNote] = useState('')
  const [choice, setChoice] = useState('')
  const {kind, title, result, source, threadId, messageId} = item
  const thread = threads.find(t=>t.id===threadId)
  const message = thread?.messages.find(m=>m.id===messageId)
  const close = ()=>work.open(undefined)
  const submit = (value?:string)=>work.resolve(item,value,note)
  const group = groups.find(g=>g.kind===kind)!
  return <Dialog title={group.label+'详情'} className="work-detail" close={close}>
    <h3>{title}</h3>
    <div className="work-origin">
      {thread && !thread.archived && message ?
        <button onClick={()=>{close(); visit(thread.id,message.id)}} title="定位到原消息">
          <Icon name={thread.room?'room':'chat'} size={16}/><span>{source}</span><Icon name="chevronRight" size={14}/>
        </button> : <span>{source}{threadId && (thread?.archived?' · 已归档':' · 来源已删除')}</span>}
      {item.due && <span>{item.due} 截止</span>}
    </div>
    {item.request && <p>{item.request}</p>}
    {item.scope && <div className="work-scope">
      <b>分享范围</b>
      <p>{item.scope}</p>
      <small>仅记录本次演示的审批结果，不会更改文件权限。</small>
    </div>}
    {item.choices && !result && <fieldset className="work-choices">
      <legend>选择方案</legend>
      {item.choices.map(option=><label key={option.label}>
        <input type="radio" name="choice" checked={choice===option.label} onChange={()=>setChoice(option.label)}/>
        <span><b>{option.label}</b><small>{option.effect}</small></span>
      </label>)}
    </fieldset>}
    {result ? <div className="work-outcome">
      <b>处理结果</b><span className="work-result" data-rejected={result==='已驳回'}>{result}</span>
      {item.choices && <p>{item.choices.find(option=>option.label===result)?.effect}</p>}
      {item.note && <p><b>备注</b>　{item.note}</p>}
    </div> : kind!=='task' && <label className="work-note">备注（选填）
      <textarea className="field" rows={2} value={note} onChange={event=>setNote(event.target.value)}
        placeholder={kind==='approval' ? '补充审批意见' : '记录选择理由'}/>
    </label>}
    <footer>
      {result && kind!=='task' ? <button className="primary" onClick={close}>关闭</button> : <>
        <button onClick={close}>取消</button>
        {kind==='task' && <button className="primary" onClick={()=>submit(result ? undefined : '已完成')}>
          {result?'恢复待办':'标为完成'}</button>}
        {kind==='approval' && <>
          <button className="work-reject" onClick={()=>submit('已驳回')}>驳回</button>
          <button className="primary" onClick={()=>submit('已通过')}>通过</button>
        </>}
        {kind==='decision' && <button className="primary" disabled={!choice}
          onClick={()=>submit(choice)}>确认决策</button>}
      </>}
    </footer>
  </Dialog>
}
