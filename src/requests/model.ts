export type Choice = {id:string; label:string; effect:string}
export type ApprovalInfo = {
  provider: string
  icon?: 'gmail'
  simulated?: boolean
  receipts?: Record<'allow'|'deny',string>
  action: string
  description: string
  detailsLabel?: string
  details: {label:string; value:string; preview?:boolean}[]
}

export function approvalAction(approval:ApprovalInfo) {
  return approval.simulated?'Approve':'Allow'
}

export type Answer = {kind:'allow'|'deny'} | {kind:'choice'; choiceId:string}

export type ChatRequest = {
  id: string
  title: string
  request: string
  result?: Answer
  note?: string
  resolvedAt?: string
} & (
  | {kind:'approval'; approval:ApprovalInfo; choices?:never}
  | {kind:'decision'; choices:Choice[]}
)

export function answerLabel(result:Answer, choices?:Choice[]) {
  if (result.kind==='choice') return choices?.find(c=>c.id===result.choiceId)?.label ?? 'Selected'
  return result.kind==='allow'?'Allowed':'Rejected'
}
