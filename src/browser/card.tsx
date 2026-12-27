import { Globe } from './globe'
import { useBrowserSurface } from './surface'
import { status, type BrowserSession } from './session'
import './card.css'

export function BrowserCard({session,open}:{session:BrowserSession;open:()=>void}) {
  const {title,phase} = session
  const {thumbnail} = useBrowserSurface(session)
  const live = phase==='manual'||phase==='working'
  const detail = phase==='manual' ? '你可以控制浏览器' : title
  return <div className="web-card" data-phase={phase}>
    <div className="web-card-heading">
      <span><Globe done={phase==='done'} size={22}/></span>
      <div><strong>浏览器</strong><div role="status">{status[phase]} · {detail}</div></div>
    </div>
    <div className="web-thumbnail">
      <div className="web-mini" aria-hidden="true" inert>
        {thumbnail}
      </div>
      <button aria-label={live?'打开浏览器会话':'打开浏览器预览'} onClick={open}/>
    </div>
    <button className="web-open" onClick={open}>{live?'打开浏览器':'打开预览'}</button>
  </div>
}
