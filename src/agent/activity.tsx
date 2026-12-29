import { useState } from 'react'
import { useSession, useSnapshot } from '../data/session'
import { useFeatures } from '../features'
import { Markdown } from '../files/markdown'
import type { StartDiscussion, Thread } from '../chat/model'
import { Dialog, Icon } from '../ui'
import type { Activity, Step, ScheduledTask } from './model'
import './activity.css'

export type ActivityLinks = {
  threads?: Thread[]
  onLocate: (threadId:string, messageId:string)=>void
  onPermissions: ()=>void
  onDraft: StartDiscussion
}

export function ActivityDetail({entry,close,onLocate,threads}:Pick<ActivityLinks,'onLocate'|'threads'> & {
  entry: Activity; close:()=>void
}) {
  const [selected, select] = useState<Step>()
  const start:Step = ['Started',entry.detail]
  const end:Step = [entry.waiting || 'Done',entry.summary]
  const origin = entry.origin
  function row(step:Step) {
    const done = step===end
    return <button key={step[0]} aria-pressed={step[0]===selected?.[0]} onClick={()=>select(step)}>
      <span className={done?'at-done':step===start?'at-start':'at-dot'}>
        {step!==start && <Icon name={done && entry.waiting?'clock':'check'} size={10}/>}
      </span>
      {step[0]}
    </button>
  }
  return <Dialog title={entry.title} close={close} className="at-dialog">
    <span className="at-status" data-waiting={!!entry.waiting}>{end[0]}</span>
    <div className="at-content">
      <div className="at-steps" role="group" aria-label="Activity steps">
        <div>{[start,...entry.steps,end].map(row)}</div>
        {entry.childSteps && <div><h3>Subagent 01</h3>{entry.childSteps.map(row)}</div>}
      </div>
      <article key={selected?.[0]} aria-live="polite">
        <h3>{!selected || selected[0]===end[0]?'Summary':selected[0]}</h3>
        <Markdown text={selected?.[1] || entry.summary}/>
        {origin && (!threads || threads.some(t=>t.id===origin[0] && !t.archived)) &&
          <button className="at-origin" onClick={()=>{close();onLocate(...origin)}}>
          <Icon name="chat" size={16}/>View original message<Icon name="chevronRight" size={14}/>
        </button>}
      </article>
    </div>
  </Dialog>
}

export function Schedule({onPermissions,onDraft}:Pick<ActivityLinks,'onPermissions'|'onDraft'>) {
  const {simulatedPermissions,sideChats} = useFeatures()
  const {agent,run} = useSession()
  const {schedules} = useSnapshot(agent)
  const [all,setAll] = useState(false)
  const [selected,select] = useState<string>()
  const [deleting,confirmDelete] = useState(false)
  const visible = schedules.filter(task=>task.status!=='removed')
  const removedExample = schedules.find(task=>task.simulated && task.status==='removed')
  const current = visible.find(task=>task.id===selected)
  const enabled = current?.status==='enabled'

  function row(task:ScheduledTask, subtitle:string) {
    return <button key={task.id} className="ap-row ap-task" onClick={()=>select(task.id)}>
      <span className="ap-clock"/>
      <span><strong>{task.title}</strong>{subtitle}</span>
    </button>
  }
  return <>
    <div className="ap-schedules">
      <button className="ap-all" aria-label="View all scheduled tasks" onClick={()=>setAll(true)}>View all</button>
      {visible.length ? <details className="ap-group" open>
        <summary>{visible.length} {visible.length===1?'scheduled task':'scheduled tasks'}<Icon name="chevronDown" size={17}/></summary>
        {visible.map(task=>row(task,task.status==='enabled'?task.interval:'Paused'))}
      </details> : <span>No scheduled tasks</span>}
    </div>
    {all && <Dialog title="Scheduled tasks" className="sc-list" close={()=>setAll(false)}>
      {!visible.length && <p>No scheduled tasks{removedExample &&
        <button onClick={()=>run(agent.schedule(removedExample.id,'paused'))}>Restore demo</button>}</p>}
      {(['enabled','paused'] as const).map(status=>{
        const rows = visible.filter(task=>task.status===status)
        return rows.length>0 && <div key={status}><h3>{status==='enabled'?'Active':'Paused'}</h3>
          {rows.map(task=>row(task,task.interval))}
        </div>
      })}
    </Dialog>}
    {current && <Dialog title={current.title} className="sc-detail" close={()=>select(undefined)}>
      <span className="sc-status">{enabled?'Active':'Paused'}</span>
      <p>{current.interval}</p>
      <div className="sc-controls">
        <button role="switch" aria-label="Run on schedule" aria-checked={enabled}
          onClick={()=>run(agent.schedule(current.id,enabled?'paused':'enabled'))}>
          <span>Run on schedule{current.simulated && <small>Demo only. This task will not run.</small>}</span>
          <i/>
        </button>
        {simulatedPermissions && <button onClick={()=>{select(undefined);onPermissions()}}>Permissions<Icon name="chevronRight" size={15}/></button>}
      </div>
      <details className="sc-history" open>
        <summary>Run history<Icon name="chevronDown" size={14}/></summary>
        {current.runs.length ? current.runs.map((run,i)=><p key={i}>{run}</p>) : <p>Not run yet</p>}
      </details>
      {sideChats && <button className="sc-edit" onClick={()=>{
        select(undefined)
        setAll(false)
        onDraft(current.title,'Please change the scheduled task "'+current.title+'". It currently checks '+current.interval+'. I would like to change it to')
      }}>Edit in chat</button>}
      <button className="sc-delete" onClick={()=>confirmDelete(true)}>Delete</button>
    </Dialog>}
    {deleting && current && <Dialog title="Delete scheduled task?" className="sc-confirm" close={()=>confirmDelete(false)}>
      <p>{current.simulated?'This will remove the task from this demo.':'This will remove the scheduled task.'} "{current.title}"</p>
      <footer>
        <button onClick={()=>confirmDelete(false)}>Cancel</button>
        <button className="primary destructive" onClick={()=>run(agent.schedule(current.id,'removed'),()=>{
          confirmDelete(false)
          select(undefined)
        })}>Delete</button>
      </footer>
    </Dialog>}
  </>
}
