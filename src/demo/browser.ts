import type { Message, Thread } from '../chat/model'
import type { BrowserSession } from '../browser/session'
import { pages } from '../browser/local'

export function browserMessage(time:string, site:'rooms'|'example', phase:BrowserSession['phase']):Message {
  const title = site==='rooms' ? '查看明天可用的会议室' : '在内置浏览器打开示例页'
  return {id:crypto.randomUUID(),role:'agent',time,text:'浏览器 · '+title,
    browser:{id:crypto.randomUUID(),title,phase,url:pages[site].url,startedAt:phase==='working'?Date.now():undefined}}
}

export const browserDemo:Thread = {
  id:'browser-demo', title:'浏览器接管',
  messages:[
    {id:'web-request',role:'user',time:'10:25',divider:'今天 10:25',text:'周五复测前，我想先试一次接管。用内置浏览器打开 example.com，停在首页就好。'},
    {id:'web-start',role:'agent',time:'10:25',text:'我会用本地示例页演示，停在首页等你接手。'},
    browserMessage('10:25','example','done'),
    {id:'web-ready',role:'agent',time:'10:25',text:'接管后，点标签旁的「＋」打开示例页。点「完成」交还控制权。'},
  ],
}
