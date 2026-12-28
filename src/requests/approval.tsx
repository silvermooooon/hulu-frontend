import { Fragment, useState } from 'react'
import { Icon } from '../ui'
import { approvalAction, type ApprovalInfo, type ChatRequest } from './model'
import './approval.css'

type ApprovalProps = {
  agentName: string
  source: string
  card: Extract<ChatRequest,{kind:'approval'}>
  resolve: (result:'allow'|'deny') => void
}

export function ApprovalDescription({approval, description=approval.description}:{
  approval:ApprovalInfo; description?:string
}) {
  const [expanded, setExpanded] = useState(false)
  const detailsLabel = approval.detailsLabel ?? 'More details'
  const preview = approval.details.filter(field=>field.preview)
  const details = approval.details.filter(field=>!field.preview)
  function fields(rows:ApprovalInfo['details']) {
    return <dl>{rows.map(({label,value})=><Fragment key={label}>
      <dt>{label}</dt><dd>{value}</dd>
    </Fragment>)}</dl>
  }
  return <div className="approval-description">
    {details.length ? <button aria-expanded={expanded} title={(expanded?'Hide ':'Show ')+detailsLabel}
      onClick={()=>setExpanded(!expanded)}>
      {description}<span>{detailsLabel}<Icon name="chevronDown" size={14}/></span>
    </button> : <div className="approval-notice">{description}</div>}
    {!!preview.length && fields(preview)}
    {!!details.length && <div className="approval-extra" inert={!expanded}>
      <div>{fields(details)}</div>
    </div>}
  </div>
}

export function ApprovalActions({approval,resolve}:{approval?:ApprovalInfo; resolve:ApprovalProps['resolve']}) {
  return <>
    <button className="approval-reject" onClick={()=>resolve('deny')}>Decline</button>
    <button className="primary" onClick={()=>resolve('allow')}>{approval?approvalAction(approval):'Approve'}</button>
  </>
}

export function ApprovalCard({agentName, source, card, resolve}: ApprovalProps) {
  const {approval} = card
  const description = approval.simulated ? approval.description : `${agentName} wants to ${approval.description}. This task is from ${source}.`
  return <section className="approval-card" aria-label={approval.provider+(approval.simulated?' demo approval':' approval request')}>
    <header>
      {approval.icon==='gmail' ? <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285f4" d="M2 7v11q0 1.5 1.5 1.5H6V7Z"/>
        <path fill="#34a853" d="M22 7v11q0 1.5-1.5 1.5H18V7Z"/>
        <path fill="#ea4335" d="M6 5 12 9.5 18 5v5l-6 4.5L6 10Z"/>
        <path fill="#c5221f" d="M2 7a2.5 2.5 0 0 1 4-2v5Z"/>
        <path fill="#fbbc04" d="M22 7a2.5 2.5 0 0 0-4-2v5Z"/>
      </svg> : <Icon name="check" size={24}/>}
      {approval.simulated ? card.title : `Allow ${agentName} to ${approval.action} later in this task?`}
    </header>
    <ApprovalDescription approval={approval} description={description}/>
    <footer><ApprovalActions approval={approval} resolve={resolve}/></footer>
  </section>
}
