import { resultLabel, type WorkItem } from '../work/model'
import type { Activity, ApprovalRow, ByDate } from './model'

type Card = Extract<WorkItem,{fromCard:true}>
type LinkedApproval = [...ApprovalRow,itemKey?:string]

function mergeCards<Row>(items:WorkItem[],history:ByDate<Row>,project:(card:Card)=>Row) {
  const groups = new Map<string,Row[]>([['Today',[]]])
  for (const item of items) {
    if (!item.fromCard) continue
    const rows = groups.get(item.day) ?? []
    rows.push(project(item))
    groups.set(item.day,rows)
  }
  for (const [day,past] of history) groups.set(day,[...(groups.get(day)??[]),...past])
  return Array.from(groups).filter(([,rows])=>rows.length)
}

export function approvalGroups(items:WorkItem[],history:ByDate<ApprovalRow>) {
  return mergeCards<LinkedApproval>(items.filter(item=>item.kind==='approval'),history,item=>[
    item.title,resultLabel(item) || 'Approval needed',item.resolvedAt || item.source,item.request,item.key,
  ])
}

export function activityGroups(items:WorkItem[],history:ByDate<Activity>) {
  return mergeCards<Activity>(items,history,item=>{
    const approval = item.kind==='approval'
    const notice = approval && item.approval.simulated ? item.approval.description : undefined
    const prompt = approval ? notice ?? 'Authorization was requested for this action.' : item.choices.map(c=>'- '+c.label).join('\n')
    const waiting = item.result ? undefined : approval?'Waiting for approval':'Waiting for a choice'
    return {
      title:item.title,detail:notice??item.request,time:item.resolvedAt || item.source,waiting,
      origin:[item.threadId,item.messageId],
      steps:[
        [approval?'Review request':'Organize options',item.request],
        [approval?'Request approval':'Ask a question',prompt],
      ],
      summary:waiting?'Request sent. '+waiting+'.':'Result: '+resultLabel(item)+'.',
    }
  })
}
