import { Globe } from './globe'
import { useBrowserSurface } from './surface'
import type { BrowserSession } from './session'
import './card.css'

export function BrowserCard({session,agentName,open}:{session:BrowserSession;agentName:string;open:()=>void}) {
  const {phase} = session
  const {title,label,thumbnail} = useBrowserSurface(session,agentName)
  const manual = phase==='manual'
  const working = phase==='working'
  const previewLabel = manual?'打开正在控制的浏览器':working?'打开浏览器会话':'打开浏览器预览'
  return <div className="web-card" data-phase={phase}>
    <div className="web-card-heading">
      <span><Globe done={phase==='done'} size={22}/></span>
      <div><strong>浏览器</strong>
        <div role={manual?undefined:'status'} title={title}>{!manual && label+' · '}{title}</div>
      </div>
    </div>
    <div className="web-thumbnail">
      <div className="web-mini" aria-hidden="true" inert>
        {thumbnail}
      </div>
      <button aria-label={previewLabel} onClick={open}/>
    </div>
    {manual ? <div className="web-owner" role="status">{label}</div>
      : <button className="web-open" onClick={open}>{working?'打开浏览器':'打开预览'}</button>}
  </div>
}
