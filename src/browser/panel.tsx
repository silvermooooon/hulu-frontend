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
  const {page,title,label,render} = useBrowserSurface(session,agentName)
  const [pending,setPending] = useState<'opening'|BrowserAction|undefined>('opening')
  const loading = !!pending
  useEffect(()=>{
    if (!pending) return
    const ready = ()=>setPending(undefined)
    const dispatch = ()=>{
      const request = pending==='opening' ? control.waitForPending(session.id) : control.send(session.id,pending)
      request.then(ready,ready)
    }
    if (pending==='stop') return dispatch()
    const timer = window.setTimeout(dispatch,pending==='opening'?340:460)
    return ()=>clearTimeout(timer)
  },[pending,session.id,control])

  return <section className="web-panel" aria-label="浏览器会话查看工具" data-phase={phase}>
    <header className="web-header">
      <div className="web-heading">
        <strong>{manual?'全由你掌控':title}</strong>
        <div>
          {!manual && <span title={label}>{label} · </span>}
          <span title={page.url}>{page.domain}</span>
          {page.url && <button title="复制链接" aria-label="复制链接" onClick={()=>copyText(page.url,toast)}>
            <Icon name="copy" size={12}/>
          </button>}
        </div>
      </div>
      {phase==='working' && <button className="web-stop" disabled={loading} onClick={()=>setPending('stop')}>
        <Icon name="stop" size={16}/>停止任务
      </button>}
      {phase!=='stopped' && <button className="web-take" onClick={()=>setPending(manual?'release':'take')} disabled={loading}
          title={manual?'把浏览器控制权交还给助手':'控制浏览器'} aria-busy={loading}>
          {manual && <Icon name="check" size={16}/>}{manual?'完成':'控制浏览器'}
        </button>}
      <button className="round" title="关闭浏览器会话面板" aria-label="关闭浏览器会话面板" onClick={close}>
        <Icon name="close" size={20}/>
      </button>
    </header>
    <div className="web-windows" role="tablist" aria-label="打开浏览器窗口">
      <div role="tab" aria-selected="true" aria-label={'浏览器窗口：'+page.domain}>
        {phase==='done'?<span className="web-checked"><Icon name="check" size={10}/></span>:<Globe size={13}/>}
        <span>{page.domain}</span>
        <button title="关闭浏览器窗口" aria-label={'关闭浏览器窗口：'+page.domain} onClick={close}>
          <Icon name="close" size={14}/>
        </button>
      </div>
    </div>
    {pending==='opening' ? <div className="web-loading" role="status">正在准备浏览器预览</div> :
      render({close,enabled:manual&&!loading,toast,workingSince:phase==='working'&&!loading?session.startedAt:undefined})}
  </section>
}
