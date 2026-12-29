import { useRef, useState, type ReactNode } from 'react'
import { useExtensions, type HuluExtensionProps } from '../extensions'
import { Dialog, Icon } from '../ui'
import { useSelectionMark } from '../motion/selection'
import { ApprovalActions, ApprovalDescription } from '../requests/approval'
import { resultLabel, type Resolution, type WorkItem } from './model'
import type { Work } from './useWork'
import './work.css'

const groups = [
  {kind:'approval', label:'Approvals', detail:'Approval'},
  {kind:'decision', label:'Decisions', detail:'Decision'},
  {kind:'task', label:'Tasks', detail:'Task'},
] as const

export function WorkPage({work, goals}:{work:Work; goals:ReactNode}) {
  const [selectionName, select] = useState('Pending')
  const tab = !goals && selectionName==='Goals' ? 'Pending' : selectionName
  const selection = useSelectionMark()
  const done = tab==='Completed'
  return <section className="workspace-page work-page" aria-label="My work">
    <div className="wp-content">
      <header className="work-heading">
        <h1>My work</h1>
        <div className="work-tabs" role="group" aria-label="Work categories">
          {(goals ? ['Pending','Completed','Goals'] : ['Pending','Completed']).map(name=>
            <button key={name} aria-pressed={name===tab} onClick={()=>select(name)}>{name===tab && selection}{name}</button>)}
        </div>
      </header>
      {!!goals && <div hidden={tab!=='Goals'}>{goals}</div>}
      {tab!=='Goals' && groups.map(group=>{
        const rows = work.items.filter(item=>item.kind===group.kind && !!item.result===done)
        if (!rows.length) return null
        return <section className="work-group" data-kind={group.kind} key={tab+group.kind}>
          <h2>{group.label}<span>{rows.length}</span></h2>
          <div className="work-list">
            {rows.map(item=><WorkRow key={item.key} item={item} work={work}/>)}
          </div>
        </section>
      })}
      {tab==='Pending' && !work.pendingCount && <p className="wp-empty">No pending work</p>}
      {done && work.pendingCount===work.items.length && <p className="wp-empty">No completed work</p>}
    </div>
  </section>
}

function canComplete(item:WorkItem) {
  return item.kind==='task' && (item.canComplete ?? !item.tracking)
}

function WorkRow({item, work}:{item:WorkItem; work:Work}) {
  const {result, kind, title, source, due} = item
  const manual = canComplete(item)
  const summary = kind==='task' && item.tracking?.summary
  const outcome = resultLabel(item)
  return <div className="work-row">
    {manual && <button className="work-mark" role="checkbox" aria-checked={!!result}
      aria-label={(result?'Mark as pending':'Mark complete')+' · '+title}
      onClick={()=>work.resolve(item,result ? undefined : {kind:'complete'})}>
      <span>{result && <Icon name="check" size={15}/>}</span>
    </button>}
    <button className="work-open" onClick={()=>work.open(item.key)}>
      {kind==='task' && !manual && <span className="work-symbol"><Icon name={result?'check':'clock'}/></span>}
      <strong>{title}</strong>
      <span className="work-meta">{summary && summary!==outcome ? summary : source}</span>
      {result ? <span className="work-result" data-rejected={result.kind==='deny'}>{outcome}</span>
        : due && <span className="work-due"><Icon name="clock" size={14}/>{due}</span>}
      <Icon name="chevronRight" size={16}/>
    </button>
  </div>
}

type DetailProps = Omit<HuluExtensionProps['workDetail'],'item'|'children'|'close'>

export function WorkDialog(props:DetailProps) {
  const {active} = props.work
  return active && <WorkDetail key={active.key} {...props} item={active}/>
}

function WorkDetail({work,visit,threads,toast,followUp,item:current}:DetailProps & {item:WorkItem}) {
  const {workDetail:Detail} = useExtensions()
  const [note, setNote] = useState('')
  const [choice, setChoice] = useState('')
  // The list may publish the result before the browser captures the outgoing form.
  const [submitted,setSubmitted] = useState<WorkItem>()
  const item = submitted ?? current
  const {kind, title, result, source, threadId, messageId} = item
  const readOnly = kind==='task' ? !canComplete(item) : !!result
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
      toast(value.kind==='choice' ? 'Selected “'+label+'.”' : approval?.receipts?.[value.kind] ?? label+'.')
    }).catch(()=>setSubmitted(undefined))
  }
  const group = groups.find(g=>g.kind===kind)!
  const content = <>
    <div className="work-origin">
      {thread && !thread.archived && messageId && (message || thread.history) ?
        <button onClick={()=>{close(); visit(thread.id,messageId)}} title="Go to original message">
          <Icon name={thread.room?'room':'chat'} size={16}/><span>{source}</span><Icon name="chevronRight" size={14}/>
        </button> : <span>{source}{threadId && (thread?.archived?' · Archived':' · Source unavailable')}</span>}
      {item.due && <span>Due {item.due}</span>}
    </div>
    {approval?.simulated && approval.details.some(field=>field.preview)
      ? <ApprovalDescription approval={approval}/>
      : item.request && <p>{item.request}</p>}
    {item.scope && <div className="work-scope">
      <b>Sharing scope</b>
      <p>{item.scope}</p>
      {item.simulated && <small>This demo only records the approval result. It does not change file permissions.</small>}
    </div>}
    {item.choices && !result && <fieldset className="work-choices" aria-label="Choose an option" inert={!!submitted}>
      {item.choices.map(option=><label key={option.id}>
        <input type="radio" name="choice" checked={choice===option.id} onChange={()=>setChoice(option.id)}/>
        <span><b>{option.label}</b><small>{option.effect}</small></span>
      </label>)}
    </fieldset>}
    {result ? <div className="work-outcome">
      <b>Result</b><span className="work-result" data-rejected={result.kind==='deny'}>{resultLabel(item)}</span>
      {result.kind==='choice' && <p>{item.choices?.find(option=>option.id===result.choiceId)?.effect}</p>}
      {item.note && <p><b>Note</b> {item.note}</p>}
    </div> : kind!=='task' && <label className="work-note">Note (optional)
      <textarea className="field" rows={2} value={note} readOnly={!!submitted} onChange={event=>setNote(event.target.value)}/>
    </label>}
    <footer aria-busy={!!submitted}>
      {readOnly ? <button className="primary" onClick={dismiss}>Close</button> : <>
        <button onClick={dismiss}>Cancel</button>
        {kind==='task' && <button className="primary" onClick={()=>submit(result ? undefined : {kind:'complete'})}>
          {result?'Mark as pending':'Mark complete'}</button>}
        {kind==='approval' && <ApprovalActions approval={approval} resolve={kind=>submit({kind})}/>}
        {kind==='decision' && <button className="primary" disabled={!choice}
          onClick={()=>submit({kind:'choice',choiceId:choice})}>Confirm decision</button>}
      </>}
    </footer>
  </>
  return <Dialog title={title} ariaLabel={title+' · '+group.detail+' details'} className="work-detail" close={close} dismissRef={dismissRef}>
    {Detail ? <Detail {...{item,work,threads,visit,toast,followUp,close}}>{content}</Detail> : content}
  </Dialog>
}
