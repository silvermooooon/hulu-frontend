import { DemoPage } from './pages'
import { status, type BrowserSession } from './session'
import './card.css'

export function Globe({done=false,size=18}:{done?:boolean;size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {done ? <>
      <path d="M11 21.5a9.5 9.5 0 1 1 10.5-10M12 2.5c-4.8 0-5.1 18-1 19m1-19q3.5 0 3.7 11M13 18l3 3 6-6"/>
      <path d="M2.8 12h18.4"/>
    </> : <><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M2.5 12h19"/></>}
  </svg>
}

export function BrowserCard({session,open}:{session:BrowserSession;open:()=>void}) {
  const {title,phase,active,tabs} = session
  const live = phase==='manual'||phase==='working'
  const detail = phase==='manual' ? '你可以控制浏览器' : title
  return <div className="web-card" data-phase={phase}>
    <div className="web-card-heading">
      <span><Globe done={phase==='done'} size={22}/></span>
      <div><strong>浏览器</strong><div role="status">{status[phase]} · {detail}</div></div>
    </div>
    <div className="web-thumbnail">
      <div className="web-mini" aria-hidden="true" inert>
        <DemoPage tab={tabs[active]} visit={()=>{}} book={()=>{}}/>
      </div>
      <button aria-label={live?'打开浏览器会话':'打开浏览器预览'} onClick={open}/>
    </div>
    <button className="web-open" onClick={open}>{live?'打开浏览器':'打开预览'}</button>
  </div>
}
