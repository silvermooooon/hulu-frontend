import type { ChatFile } from '../files/model'

export type WorkCommand = {
  workId:string
  taskId:string
  version:number|string
} & (
  | {action:'pause'|'resume'|'cancel'|'confirm'|'recheck'}
  | {action:'update'|'answer'; text:string}
)

export type TrackedTask = {
  id:string
  title:string
  status:string
  detail?:string
  progress?:number
  actions?:WorkCommand['action'][]
}

export type WorkTracking = {
  version:WorkCommand['version']
  summary:string
  tasks:TrackedTask[]
  files?:ChatFile[]
  activity?:{id:string; text:string; time?:string}[]
  // The service publishes the final outcome separately from command acceptance.
  receipt?:{state:'accepted'|'applied'|'conflict'|'failed'; text:string}
}
