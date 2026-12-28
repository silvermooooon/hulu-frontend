import type { Source } from '../data/source'

export const statusLabels = {
  idle: 'Connected', thinking: 'Thinking', working: 'Working', done: 'Done', offline: 'Offline',
}

export type Agent = { name: string; status: keyof typeof statusLabels }

export type Profile = Agent & {persona:string; memory:string}

export type Step = [label:string, text:string]
export type Activity = {
  title:string
  detail:string
  time:string
  summary:string
  waiting?:string
  steps:Step[]
  childSteps?:Step[]
  origin?:[threadId:string,messageId:string]
}

export type ByDate<Row> = [date: string, entries: Row[]][]
export type ApprovalRow = [title: string, result: string, time: string, detail: string]

export type ScheduledTask = {
  id:string
  simulated?:boolean
  title:string
  interval:string
  status:'paused' | 'enabled' | 'removed'
  runs:string[]
}

export type AgentData = {
  profile:Profile
  activities:ByDate<Activity>
  approvals:ByDate<ApprovalRow>
  schedules:ScheduledTask[]
}

export type AgentService = Source<AgentData> & {
  change: (patch:Partial<Profile>)=>Promise<void>
  schedule: (id:string, status:ScheduledTask['status'])=>Promise<void>
}
