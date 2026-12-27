import { resultLabel, type WorkItem } from '../work/model'
import type { Activity, ApprovalRow, ByDate } from './model'

type Card = Extract<WorkItem,{fromCard:true}>
type LinkedApproval = [...ApprovalRow,itemKey?:string]

function mergeCards<Row>(items:WorkItem[],history:ByDate<Row>,project:(card:Card)=>Row) {
  const groups = new Map<string,Row[]>([['今天',[]]])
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
    item.title,resultLabel(item) || '需要批准',item.resolvedAt || item.source,item.request,item.key,
  ])
}

export function activityGroups(items:WorkItem[],history:ByDate<Activity>) {
  return mergeCards<Activity>(items,history,item=>{
    const approval = item.kind==='approval'
    const notice = approval && item.approval.simulated ? item.approval.description : undefined
    const prompt = approval ? notice ?? '已向你请求此次操作的授权。' : item.choices.map(c=>'- '+c.label).join('\n')
    const waiting = item.result ? undefined : approval?'等待批准':'等待选择'
    return {
      title:item.title,detail:notice??item.request,time:item.resolvedAt || item.source,waiting,
      origin:[item.threadId,item.messageId],
      steps:[
        [approval?'核对请求':'整理选项',item.request],
        [approval?'发起审批':'发出询问',prompt],
      ],
      summary:waiting?'请求已发出，'+waiting+'。':'处理结果为「'+resultLabel(item)+'」。',
    }
  })
}
