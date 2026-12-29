import { useEffect, useState } from 'react'
import { useSession } from '../data/session'
import type { HuluExtensionProps } from '../extensions'
import { downloadFile, fileAccess } from '../files/model'
import { Icon } from '../ui'
import type { TrackedTask, WorkCommand, WorkTracking } from './trackingModel'
import './tracking.css'

export function RecentWork({main,work,close}:HuluExtensionProps['recentWork']) {
  const [expanded,expand] = useState(true)
  const entries = work.items.filter(item=>item.kind==='task' && item.tracking && (!item.threadId || item.threadId===main.id))
  if (!entries.length) return null
  return <>
    <div className="thread-heading">
      <button aria-expanded={expanded} onClick={()=>expand(!expanded)}>
        Recent work<Icon name="chevronDown" size={14}/>
      </button>
    </div>
    {expanded && <div className="thread-items">
      {entries.map(item=><div className="thread tracked-work" key={item.key}>
        <button className="thread-title" title={item.title} onClick={()=>{close();work.open(item.key)}}>
          {item.title}<small>{!item.fromCard && item.tracking?.summary}</small>
        </button>
      </div>)}
    </div>}
  </>
}

export function TrackingDetail({item,threads,visit,followUp,close,children}:HuluExtensionProps['workDetail']) {
  const {files:service,run} = useSession()
  const [saved,setSaved] = useState<string>()
  useEffect(()=>{
    if (saved===undefined) return
    const timer = window.setTimeout(()=>setSaved(undefined),2000)
    return ()=>clearTimeout(timer)
  },[saved])
  if (item.kind!=='task' || !item.tracking) return children
  const saveCopy = service?.saveCopy
  const {tracking,threadId,messageId} = item
  const {activity,files,receipt} = tracking
  return <>
    <div className="work-origin">
      {threadId && messageId && threads.some(t=>t.id===threadId && !t.archived) &&
        <button onClick={()=>{close();visit(threadId,messageId)}}><Icon name="chat" size={16}/>View original message</button>}
      <span>{tracking.summary}</span>
    </div>
    <div className="tracking-scroll">
      <TrackedTasks workId={item.id} tracking={tracking}/>
      {!!files?.length && <section className="tracking-files" aria-label="Work files">
        {files.map(file=>{
          const access = fileAccess(file,service)
          const key = file.id ?? file.name
          return <div key={key}>
            {access.download ? <button onClick={()=>run(downloadFile(file,service))}>
              <Icon name="file" size={17}/>{file.name}<Icon name="download" size={17}/>
            </button> : <span>{file.name}</span>}
            {access.saveCopy && saveCopy && <div className="tracking-copy">
              <button onClick={()=>run(saveCopy(file),()=>setSaved(key))}>
                Save a copy<Icon name="copy" size={17}/>
              </button>
              <span className="work-result" role="status">{saved===key && 'Copy saved.'}</span>
            </div>}
          </div>
        })}
      </section>}
      {!!activity?.length && <details className="tracking-history">
        <summary>Activity</summary>
        <ol>{activity.map(row=><li key={row.id}>{row.time && <time>{row.time}</time>}{row.text}</li>)}</ol>
      </details>}
    </div>
    <footer className="tracking-footer">
      {receipt && <p className="tracking-receipt" role="status" data-state={receipt.state}>
        <b>{receiptLabels[receipt.state]}</b> {receipt.text}
      </p>}
      <button onClick={()=>{
        close()
        followUp('',{id:item.id,label:item.title,kind:'work'})
      }}><Icon name="chat" size={16}/>Follow up in chat</button>
    </footer>
  </>
}

const receiptLabels = {
  accepted:'Request accepted.',applied:'Change applied.',conflict:'Work changed.',failed:'Change failed.',
}
const labels = {
  pause:'Pause',resume:'Resume',cancel:'Cancel task',update:'Change instructions',
  answer:'Answer',confirm:'Confirm result',recheck:'Check again',
}
type Editor = {
  taskId:string
  version:WorkCommand['version']
  action:'update'|'answer'|'cancel'
  text:string
}

function TrackedTasks({workId,tracking}:{workId:string;tracking:WorkTracking}) {
  const {work,run} = useSession()
  const {version,tasks,receipt} = tracking
  const [draft,edit] = useState<Editor>()
  const editor = draft && tasks.some(task=>task.id===draft.taskId && task.actions?.includes(draft.action)) ? draft : undefined
  const [sending,submit] = useState(false)
  const pending = sending || receipt?.state==='accepted'
  function send(command:WorkCommand) {
    if (!work.control || pending) return
    submit(true)
    run(work.control(command).finally(()=>submit(false)),()=>edit(undefined))
  }
  function choose(task:TrackedTask,action:WorkCommand['action']) {
    if (action==='update' || action==='answer' || action==='cancel') {
      edit({taskId:task.id,version,action,text:''})
    } else send({workId,taskId:task.id,version,action})
  }
  function form({taskId,action,text,version:original}:Editor) {
    const stale = original!==version
    return <form className="tracking-editor" onSubmit={event=>{
      event.preventDefault()
      if (stale) return
      if (action==='cancel') send({workId,taskId,version,action})
      else if (text.trim()) send({workId,taskId,version,action,text:text.trim()})
    }}>
      {action==='cancel' ? <b>Cancel this task?</b> :
        <label className="work-note">{action==='answer'?'Your answer':'New instructions'}
          <textarea className="field" rows={2} autoFocus value={text}
            onChange={e=>edit({taskId,action,version:original,text:e.target.value})}/>
        </label>}
      {stale && <small role="alert">Work changed while you were editing. Review the latest task before submitting.</small>}
      <div className="tracking-actions">
        <button type="button" onClick={()=>edit(undefined)}>Back</button>
        {stale ? <button type="button" onClick={()=>edit({taskId,action,version,text})}>Use latest version</button> :
          <button className={action==='cancel'?'primary destructive':'primary'} disabled={action!=='cancel' && !text.trim()}>
            {action==='cancel'?'Cancel task':action==='answer'?'Send answer':'Update'}
          </button>}
      </div>
    </form>
  }
  return <fieldset className="tracking-tasks" aria-label="Work tasks" aria-busy={pending} disabled={pending}>
    {tasks.map(task=><section key={task.id}>
      <div className="tracking-heading"><b>{task.title}</b><span>{task.status}</span></div>
      {task.progress!==undefined && <progress aria-label={task.title} max={100} value={task.progress}/>}
      {task.detail && <p>{task.detail}</p>}
      {work.control && !!task.actions?.length && (editor?.taskId===task.id ?
        form(editor) : <div className="tracking-actions">
          {task.actions.map(action=><button key={action} className={action==='answer'||action==='confirm'?'primary':action==='cancel'?'danger':''}
            disabled={!!editor}
            onClick={()=>choose(task,action)}>{labels[action]}</button>)}
        </div>)}
    </section>)}
  </fieldset>
}
