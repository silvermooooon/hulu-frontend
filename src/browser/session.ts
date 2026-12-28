export type BrowserSession = {
  id:string
  title:string
  url:string
  phase:'working'|'manual'|'done'|'stopped'
  startedAt?:number
  returned?:boolean
}
export type BrowserAction = 'take' | 'release' | 'stop'

export const status = {working:'Working',manual:'You are controlling the browser',done:'Done',stopped:'Stopped'}
