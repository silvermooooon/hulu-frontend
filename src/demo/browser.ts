import type { Message, Thread } from '../chat/model'
import type { BrowserSession } from '../browser/session'
import { pages } from '../browser/local'

export function browserMessage(time:string, site:'rooms'|'example', phase:BrowserSession['phase']):Message {
  const title = site==='rooms' ? 'Find a meeting room' : 'Open example.com'
  return {id:crypto.randomUUID(),role:'agent',time,text:'Browser · '+title,
    browser:{id:crypto.randomUUID(),title,phase,url:pages[site].url,startedAt:phase==='working'?Date.now():undefined}}
}

export const browserDemo:Thread = {
  id:'browser-demo', title:'Browser handoff',
  messages:[
    {id:'web-request',role:'user',time:'10:25 AM',divider:'Today, 10:25 AM',text:'Before Friday\'s retest, I want to try a handoff. Open example.com in the built-in browser and leave it on the home page.'},
    {id:'web-start',role:'agent',time:'10:25 AM',text:'I\'ll use a local demo page and leave it open for you to take over.'},
    browserMessage('10:25 AM','example','done'),
    {id:'web-ready',role:'agent',time:'10:25 AM',text:'After you take over, click the **+** beside the tab to open a demo page. Click **Done** to return control.'},
  ],
}
