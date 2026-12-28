export type BrowserSession = {
  id:string
  title:string
  url:string
  phase:'working'|'manual'|'done'|'stopped'
  startedAt?:number
  returned?:boolean
}
export type BrowserAction = 'take' | 'release' | 'stop'

export const status = {working:'正在工作',manual:'你正在控制浏览器',done:'已完成',stopped:'已停止'}
