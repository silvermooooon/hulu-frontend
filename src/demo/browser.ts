import type { Message, Thread } from '../chat/model'
import type { BrowserSession } from '../browser/session'
import { pages } from '../browser/local'

export function browserMessage(time:string, site:'rooms'|'example', phase:BrowserSession['phase']):Message {
  const title = site==='rooms' ? '查看明天可用的会议室' : '在内置浏览器打开 example.com'
  return {id:crypto.randomUUID(),role:'agent',time,text:'浏览器 · '+title,
    browser:{id:crypto.randomUUID(),title,phase,url:pages[site].url}}
}

export const browserDemo:Thread = {
  id:'browser-demo', title:'浏览器接管',
  messages:[
    {id:'web-request',role:'user',time:'10:25',divider:'今天 10:25',text:'请在内置浏览器里打开 example.com 并让我接管操作，停在首页就好，不要用我自己的 Chrome。'},
    {id:'web-start',role:'agent',time:'10:25',text:'正在打开 example.com，停在首页等你接管。这次演示只使用本地页面。'},
    browserMessage('10:25','example','done'),
    {id:'web-ready',role:'agent',time:'10:25',text:'页面已打开。点「打开预览」，再点「控制浏览器」就可以操作了。'},
  ],
}
