import { Globe } from './globe'
import { useBrowserSurface } from './surface'
import { status, type BrowserSession } from './session'
import './card.css'

export function BrowserCard({session,open}:{session:BrowserSession;open:()=>void}) {
  const {title,phase} = session
  const {thumbnail} = useBrowserSurface(session)
  const manual = phase==='manual'
  const working = phase==='working'
  const previewLabel = manual?'打开正在控制的浏览器':working?'打开浏览器会话':'打开浏览器预览'
  return <div className="web-card" data-phase={phase}>
    <div className="web-card-heading">
      <span><Globe done={phase==='done'} size={22}/></span>
      <div><strong>浏览器</strong>
        <div role={manual?undefined:'status'}>{!manual && status[phase]+' · '}{title}</div>
      </div>
    </div>
    <div className="web-thumbnail">
      <div className="web-mini" aria-hidden="true" inert>
        {thumbnail}
      </div>
      <button aria-label={previewLabel} onClick={open}/>
    </div>
    {manual ? <div className="web-owner" role="status">{status[phase]}</div>
      : <button className="web-open" onClick={open}>{working?'打开浏览器':'打开预览'}</button>}
  </div>
}
