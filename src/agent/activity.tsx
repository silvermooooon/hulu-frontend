import { useState } from 'react'
import { useSession, useSnapshot } from '../data/session'
import { Markdown } from '../files/markdown'
import type { StartDiscussion } from '../chat/model'
import { Dialog, Icon } from '../ui'
import type { Activity, Step, ScheduledTask } from './model'
import './activity.css'

export type ActivityLinks = {
  onLocate: (threadId:string, messageId:string)=>void
  onPermissions: ()=>void
  onDraft: StartDiscussion
}

export function ActivityDetail({entry,close,onLocate}:{
  entry: Activity; close:()=>void; onLocate:ActivityLinks['onLocate']
}) {
  const [selected, select] = useState<Step>()
  const start:Step = ['已开始',entry.detail]
  const end:Step = [entry.waiting || '已完成',entry.summary]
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
      <div className="at-steps" role="group" aria-label="执行步骤">
        <div>{[start,...entry.steps,end].map(row)}</div>
        {entry.childSteps && <div><h3>子智能体 01</h3>{entry.childSteps.map(row)}</div>}
      </div>
      <article key={selected?.[0]} aria-live="polite">
        <h3>{!selected || selected[0]===end[0]?'摘要':selected[0]}</h3>
        <Markdown text={selected?.[1] || entry.summary}/>
        {origin && <button className="at-origin" onClick={()=>{close();onLocate(...origin)}}>
          <Icon name="chat" size={16}/>查看原消息<Icon name="chevronRight" size={14}/>
        </button>}
      </article>
    </div>
  </Dialog>
}

export function Schedule({onPermissions,onDraft}:Pick<ActivityLinks,'onPermissions'|'onDraft'>) {
  const {agent,run} = useSession()
  const {schedules} = useSnapshot(agent)
  const [all,setAll] = useState(false)
  const [selected,select] = useState<string>()
  const [deleting,confirmDelete] = useState(false)
  const visible = schedules.filter(task=>task.status!=='removed')
  const removedExample = schedules.find(task=>task.simulated && task.status==='removed')
  const current = visible.find(task=>task.id===selected)
  const enabled = current?.status==='enabled'

  function row(task:ScheduledTask) {
    return <button key={task.id} className="ap-row ap-task" onClick={()=>select(task.id)}>
      <span className="ap-clock"/>
      <span><strong>{task.title}</strong>{task.status==='enabled'?task.interval:'已暂停'}</span>
    </button>
  }
  return <>
    <details className="ap-group" open>
      <summary>{visible.length} 项预定任务<Icon name="chevronDown" size={17}/></summary>
      {visible.map(row)}
      <button className="ap-all" onClick={()=>setAll(true)}>查看所有预定任务</button>
    </details>
    {all && <Dialog title="预定任务" className="sc-list" close={()=>setAll(false)}>
      {!visible.length && <p>暂无预定任务{removedExample &&
        <button onClick={()=>run(agent.schedule(removedExample.id,'paused'))}>恢复示例</button>}</p>}
      {(['enabled','paused'] as const).map(status=>{
        const rows = visible.filter(task=>task.status===status)
        return rows.length>0 && <div key={status}><h3>{status==='enabled'?'已启用':'已暂停'}</h3>{rows.map(row)}</div>
      })}
    </Dialog>}
    {current && <Dialog title={current.title} className="sc-detail" close={()=>select(undefined)}>
      <span className="sc-status">{enabled?'已启用':'已暂停'}</span>
      <p>{current.interval}</p>
      <div className="sc-controls">
        <button role="switch" aria-label="按计划运行" aria-checked={enabled}
          onClick={()=>run(agent.schedule(current.id,enabled?'paused':'enabled'))}>
          <span>按计划运行{current.simulated && <small>仅作演示，任务不会实际运行。</small>}</span>
          <i/>
        </button>
        <button onClick={()=>{select(undefined);onPermissions()}}>权限<Icon name="chevronRight" size={15}/></button>
      </div>
      <details className="sc-history" open>
        <summary>运行记录<Icon name="chevronDown" size={14}/></summary>
        {current.runs.length ? current.runs.map((run,i)=><p key={i}>{run}</p>) : <p>还未运行</p>}
      </details>
      <button className="sc-edit" onClick={()=>{
        select(undefined)
        setAll(false)
        onDraft(current.title,'请帮我修改预定任务「'+current.title+'」，目前'+current.interval+'检查一次。我希望改为')
      }}>在聊天中编辑</button>
      <button className="sc-delete" onClick={()=>confirmDelete(true)}>删除</button>
    </Dialog>}
    {deleting && current && <Dialog title="删除预定任务？" className="sc-confirm" close={()=>confirmDelete(false)}>
      <p>{current.simulated?'这会从本次演示中移除':'这会移除预定任务'}「{current.title}」。</p>
      <footer>
        <button onClick={()=>confirmDelete(false)}>取消</button>
        <button className="primary destructive" onClick={()=>run(agent.schedule(current.id,'removed'),()=>{
          confirmDelete(false)
          select(undefined)
        })}>删除</button>
      </footer>
    </Dialog>}
  </>
}
