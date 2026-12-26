import { useEffect, useState } from 'react'
import { Icon, copyText } from '../ui'
import { Globe } from './card'
import { Canvas } from './canvas'
import { currentPage, pages, status, type BrowserSession } from './session'
import './panel.css'

type PanelProps = {
  session:BrowserSession
  change:(session:BrowserSession)=>void
  close:()=>void
  toast:(text:string)=>void
}

export function BrowserPanel({session,change,close,toast}:PanelProps) {
  const {phase,title,active,tabs} = session
  const manual = phase==='manual'
  const page = pages[currentPage(tabs[active])]
  const [pending,setPending] = useState<'opening'|'taking'|'returning'|'ready'>('opening')
  const loading = pending!=='ready'
  useEffect(()=>{
    if (!loading) return
    const timer = window.setTimeout(()=>{
      if (pending!=='opening') change({...session,phase:pending==='taking'?'manual':'done'})
      setPending('ready')
    },pending==='opening'?340:460)
    return ()=>clearTimeout(timer)
  },[pending,session])

  return <section className="web-panel" aria-label="浏览器会话查看工具" data-phase={phase}>
    <header className="web-header">
      <div className="web-heading">
        <strong>{manual?'全由你掌控':title}</strong>
        <div>
          {!manual && <span>{status[phase]} · </span>}
          <span title={page.url}>{page.domain}</span>
          {page.url && <button title="复制链接" aria-label="复制链接" onClick={()=>copyText(page.url,toast)}>
            <Icon name="copy" size={12}/>
          </button>}
        </div>
      </div>
      {phase==='working' && <button className="web-stop" disabled={loading} onClick={()=>change({...session,phase:'stopped'})}>
        <Icon name="stop" size={16}/>停止任务
      </button>}
      {phase!=='stopped' && <button className="web-take" onClick={()=>setPending(manual?'returning':'taking')} disabled={loading}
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
      <Canvas session={session} change={change} close={close} enabled={manual&&!loading} toast={toast}/>}
  </section>
}
