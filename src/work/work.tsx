import { useRef, useState, type ReactNode } from 'react'
import type { Thread } from '../chat/model'
import { Dialog, Icon } from '../ui'
import { useSelectionMark } from '../motion/selection'
import { ApprovalDescription } from '../requests/approval'
import { approvalAction } from '../requests/model'
import { resultLabel, type Resolution, type WorkItem } from './model'
import type { Work } from './useWork'
import './work.css'

const groups = [
  {kind:'task', pending:'我的待办', done:'已完成', label:'待办'},
  {kind:'approval', pending:'待我审批', done:'已审批', label:'审批'},
  {kind:'decision', pending:'待我决策', done:'已决策', label:'决策'},
] as const

export function WorkPage({work, goals}:{work:Work; goals:ReactNode}) {
  const [tab, select] = useState('待处理')
  const selection = useSelectionMark()
  const done = tab==='已处理'
  return <section className="workspace-page work-page" aria-label="我的事项">
    <div className="wp-content">
      <h1>我的事项</h1>
      <div className="work-tabs" role="group" aria-label="事项分类">
        {['待处理','已处理','目标'].map(name=>
          <button key={name} aria-pressed={name===tab} onClick={()=>select(name)}>{name===tab && selection}{name}</button>)}
      </div>
      <div hidden={tab!=='目标'}>{goals}</div>
      {tab!=='目标' && groups.map(group=>{
        const rows = work.items.filter(item=>item.kind===group.kind && !!item.result===done)
        if (done && !rows.length) return null
        return <section className="work-group" data-kind={group.kind} key={tab+group.kind}>
          <h2>{done ? group.done : group.pending}<span>{rows.length}</span></h2>
          {rows.length ? <div className="work-list">
            {rows.map(item=><WorkRow key={item.key} item={item} work={work}/>)}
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
      onClick={()=>work.resolve(item,result ? undefined : {kind:'complete'})}>
      <span>{result && <Icon name="check" size={15}/>}</span>
    </button>}
    <button className="work-open" onClick={()=>work.open(item.key)}>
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
      {result ? <span className="work-result" data-rejected={result.kind==='deny'}>{resultLabel(item)}</span>
        : due && <span className="work-due"><Icon name="clock" size={14}/>{due}</span>}
      <Icon name="chevronRight" size={16}/>
    </button>
  </div>
}

type DetailProps = {work:Work; visit:(thread:string, message:string)=>void; threads:Thread[]; toast:(text:string)=>void}

export function WorkDialog(props:DetailProps) {
  const {active} = props.work
  return active && <WorkDetail key={active.key} {...props} item={active}/>
}

function WorkDetail({work, visit, threads, toast, item:current}:DetailProps & {item:WorkItem}) {
  const [note, setNote] = useState('')
  const [choice, setChoice] = useState('')
  // The list may publish the result before the browser captures the outgoing form.
  const [submitted,setSubmitted] = useState<WorkItem>()
  const item = submitted ?? current
  const {kind, title, result, source, threadId, messageId} = item
  const approval = kind==='approval' && item.fromCard ? item.approval : undefined
  const thread = threads.find(t=>t.id===threadId)
  const message = thread?.messages.find(m=>m.id===messageId)
  const dismissRef = useRef<(()=>void)|null>(null)
  const close = ()=>work.open(undefined)
  const dismiss = ()=>dismissRef.current?.()
  function submit(value?:Resolution) {
    if (submitted) return
    setSubmitted(item)
    work.resolve(item,value,note,()=>{
      dismiss()
      if (!value || value.kind==='complete') return
      const label = resultLabel({...item,result:value})
      toast(value.kind==='choice' ? '已选择「'+label+'」。' : approval?.receipts?.[value.kind] ?? label+'。')
    }).catch(()=>setSubmitted(undefined))
  }
  const group = groups.find(g=>g.kind===kind)!
  return <Dialog title={group.label+'详情'} className="work-detail" close={close} dismissRef={dismissRef}>
    <h3>{title}</h3>
    <div className="work-origin">
      {thread && !thread.archived && message ?
        <button onClick={()=>{close(); visit(thread.id,message.id)}} title="定位到原消息">
          <Icon name={thread.room?'room':'chat'} size={16}/><span>{source}</span><Icon name="chevronRight" size={14}/>
        </button> : <span>{source}{threadId && (thread?.archived?' · 已归档':' · 来源已删除')}</span>}
      {item.due && <span>{item.due} 截止</span>}
    </div>
    {approval?.simulated && approval.details.some(field=>field.preview)
      ? <ApprovalDescription approval={approval}/>
      : item.request && <p>{item.request}</p>}
    {item.scope && <div className="work-scope">
      <b>分享范围</b>
      <p>{item.scope}</p>
      {item.simulated && <small>仅记录本次演示的审批结果，不会更改文件权限。</small>}
    </div>}
    {item.choices && !result && <fieldset className="work-choices" inert={!!submitted}>
      <legend>选择方案</legend>
      {item.choices.map(option=><label key={option.id}>
        <input type="radio" name="choice" checked={choice===option.id} onChange={()=>setChoice(option.id)}/>
        <span><b>{option.label}</b><small>{option.effect}</small></span>
      </label>)}
    </fieldset>}
    {result ? <div className="work-outcome">
      <b>处理结果</b><span className="work-result" data-rejected={result.kind==='deny'}>{resultLabel(item)}</span>
      {result.kind==='choice' && <p>{item.choices?.find(option=>option.id===result.choiceId)?.effect}</p>}
      {item.note && <p><b>备注</b>　{item.note}</p>}
    </div> : kind!=='task' && <label className="work-note">备注（选填）
      <textarea className="field" rows={2} value={note} readOnly={!!submitted} onChange={event=>setNote(event.target.value)}
        placeholder={kind==='approval' ? '补充审批意见' : '记录选择理由'}/>
    </label>}
    <footer aria-busy={!!submitted}>
      {result && kind!=='task' ? <button className="primary" onClick={dismiss}>关闭</button> : <>
        <button onClick={dismiss}>取消</button>
        {kind==='task' && <button className="primary" onClick={()=>submit(result ? undefined : {kind:'complete'})}>
          {result?'恢复待办':'标为完成'}</button>}
        {kind==='approval' && <>
          <button className="work-reject" onClick={()=>submit({kind:'deny'})}>{item.fromCard?'拒绝':'驳回'}</button>
          <button className="primary" onClick={()=>submit({kind:'allow'})}>{approval?approvalAction(approval):'通过'}</button>
        </>}
        {kind==='decision' && <button className="primary" disabled={!choice}
          onClick={()=>submit({kind:'choice',choiceId:choice})}>确认决策</button>}
      </>}
    </footer>
  </Dialog>
}
