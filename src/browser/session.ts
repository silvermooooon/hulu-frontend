import { defaultBooking, type Booking } from './booking'
import type { Message, Thread } from '../chat/conversations'

export const pages = {
  example: {domain:'example.com', title:'Example Domain', url:'https://example.com/'},
  details: {domain:'iana.org', title:'Example Domains', url:'https://www.iana.org/help/example-domains'},
  rooms: {domain:'rooms.qimu.example', title:'查找会议室 · 栖木办公', url:'https://rooms.qimu.example/'},
  start: {domain:'新标签页', title:'新标签页', url:''},
}
export type PageKey = keyof typeof pages
export type BrowserTab = {history:PageKey[]; position:number; booking:Booking}
export type BrowserSession = {
  title:string
  phase:'working'|'manual'|'done'|'stopped'
  tabs:BrowserTab[]
  active:number
}

export const status = {working:'正在工作',manual:'已暂停',done:'已完成',stopped:'已停止'}

export function newTab(page:PageKey):BrowserTab {
  return {history:[page],position:0,booking:defaultBooking}
}

export function currentPage(tab:BrowserTab) {
  return tab.history[tab.position]
}

export function browserMessage(time:string, site:'rooms'|'example', phase:BrowserSession['phase']):Message {
  const title = site==='rooms' ? '查看明天可用的会议室' : '在内置浏览器打开 example.com'
  return {id:crypto.randomUUID(),role:'agent',time,text:'浏览器 · '+title,
    browser:{title,phase,tabs:[newTab(site)],active:0}}
}

export const browserDemo:Thread = {
  id:'browser-demo', title:'浏览器接管', draft:{text:'',files:[]},
  messages:[
    {id:'web-request',role:'user',time:'10:25',divider:'今天 10:25',text:'请在内置浏览器里打开 example.com 并让我接管操作，停在首页就好，不要用我自己的 Chrome。'},
    {id:'web-start',role:'agent',time:'10:25',text:'正在打开 example.com，停在首页等你接管。这次演示只使用本地页面。'},
    browserMessage('10:25','example','done'),
    {id:'web-ready',role:'agent',time:'10:25',text:'页面已打开。点「打开预览」，再点「控制浏览器」就可以操作了。'},
  ],
}
