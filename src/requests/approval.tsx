import { Fragment, useState } from 'react'
import { Icon } from '../ui'
import type { ApprovalInfo } from './model'
import './approval.css'

type ApprovalProps = {
  agentName: string
  source: string
  approval: ApprovalInfo
  resolve: (result:'allow'|'deny') => void
}

export function ApprovalCard({agentName, source, approval, resolve}: ApprovalProps) {
  const [expanded, setExpanded] = useState(false)
  const toggle = expanded ? '隐藏详情' : '查看详情'
  const description = `${agentName} 想${approval.description}。此任务来自${source}。`
  return <section className="approval-card" aria-label={approval.provider+' 的批准请求'}>
    <header>
      {approval.icon==='gmail' ? <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285f4" d="M2 7v11q0 1.5 1.5 1.5H6V7Z"/>
        <path fill="#34a853" d="M22 7v11q0 1.5-1.5 1.5H18V7Z"/>
        <path fill="#ea4335" d="M6 5 12 9.5 18 5v5l-6 4.5L6 10Z"/>
        <path fill="#c5221f" d="M2 7a2.5 2.5 0 0 1 4-2v5Z"/>
        <path fill="#fbbc04" d="M22 7a2.5 2.5 0 0 0-4-2v5Z"/>
      </svg> : <Icon name="check" size={24}/>}
      允许{agentName}稍后在此任务中{approval.action}？
    </header>
    <div className="approval-description">
      <button aria-expanded={expanded} aria-label={description+' '+toggle} title={toggle}
        onClick={()=>setExpanded(!expanded)}>
        {description}<Icon name="chevronDown" size={14}/>
      </button>
      {expanded && <dl>
        {approval.details.map(({label,value})=><Fragment key={label}>
          <dt>{label}</dt><dd>{value}</dd>
        </Fragment>)}
      </dl>}
    </div>
    <footer>
      <button className="primary" onClick={()=>resolve('allow')}>允许</button>
      <button onClick={()=>resolve('deny')}>拒绝</button>
    </footer>
  </section>
}
