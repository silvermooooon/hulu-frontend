import { useEffect, useState } from 'react'
import { Icon, copyText } from '../ui'
import { Globe } from './globe'
import { useBrowserSurface } from './surface'
import type { BrowserAction, BrowserSession } from './session'
import type { BrowserControl } from './useBrowserControl'
import './panel.css'

type PanelProps = {
  session:BrowserSession
  agentName:string
  control:BrowserControl
  close:()=>void
  toast:(text:string)=>void
}

export function BrowserPanel({session,agentName,control,close,toast}:PanelProps) {
  const {phase} = session
  const manual = phase==='manual'
  const {demo,page,title,label,render} = useBrowserSurface(session,agentName)
  const [pending,setPending] = useState<'opening'|BrowserAction|undefined>('opening')
  const loading = !!pending
  useEffect(()=>{
    if (!pending) return
    const ready = ()=>setPending(undefined)
    const dispatch = ()=>{
      const request = pending==='opening' ? control.waitForPending(session.id) : control.send(session.id,pending)
      request.then(ready,ready)
    }
    if (!demo || pending==='stop') return dispatch()
    const timer = window.setTimeout(dispatch,pending==='opening'?340:460)
    return ()=>clearTimeout(timer)
  },[pending,session.id,control,demo])

  return <section className="web-panel" aria-label="Browser session viewer" data-phase={phase}>
    <header className="web-header">
      <div className="web-heading">
        <strong>{manual?'You are in control':title}</strong>
        <div>
          {!manual && <span title={label}>{label} · </span>}
          <span title={page.url}>{page.domain}</span>
          {page.url && <button title="Copy link" aria-label="Copy link" onClick={()=>copyText(page.url,toast)}>
            <Icon name="copy" size={12}/>
          </button>}
        </div>
      </div>
      {phase==='working' && <button className="web-stop" disabled={loading} onClick={()=>setPending('stop')}>
        <Icon name="stop" size={16}/>Stop task
      </button>}
      {phase!=='stopped' && <button className="web-take" onClick={()=>setPending(manual?'release':'take')} disabled={loading}
          title={manual?'Return browser control to the Agent':'Control browser'} aria-busy={loading}>
          {manual && <Icon name="check" size={16}/>}{manual?'Done':'Control browser'}
        </button>}
      <button className="round" title="Close browser session panel" aria-label="Close browser session panel" onClick={close}>
        <Icon name="close" size={20}/>
      </button>
    </header>
    <div className="web-windows" role="tablist" aria-label="Open browser window">
      <div role="tab" aria-selected="true" aria-label={'Browser window: '+page.domain}>
        {phase==='done'?<span className="web-checked"><Icon name="check" size={10}/></span>:<Globe size={13}/>}
        <span>{page.domain}</span>
        <button title="Close browser window" aria-label={'Close browser window: '+page.domain} onClick={close}>
          <Icon name="close" size={14}/>
        </button>
      </div>
    </div>
    {pending==='opening' ? <div className="web-loading" role="status">Preparing browser preview</div> :
      render({close,enabled:manual&&!loading,toast,workingSince:phase==='working'&&!loading?session.startedAt:undefined})}
  </section>
}
