import { useEffect, useRef, useState } from 'react'
import { Icon, Popover, copyText } from '../ui'
import { Globe } from './globe'
import { DemoPage } from './pages'
import { AgentPointer } from './pointer'
import { useLocalPointer } from './localPointer'
import { currentPage, newTab, pages, type PageKey, type BrowserWindow, type BrowserTab } from './local'

export type CanvasControls = {
  enabled:boolean
  workingSince?:number
  close:()=>void
  toast:(text:string)=>void
}

type CanvasProps = CanvasControls & {
  session:BrowserWindow
  stopped:boolean
  change:(session:BrowserWindow)=>void
}

export function Canvas({session,stopped,enabled,workingSince,change,close,toast}:CanvasProps) {
  const {tabs,active} = session
  const tab = tabs[active]
  const {domain,url} = pages[currentPage(tab)]
  const [address,setAddress] = useState<string>()
  const [version,reload] = useState(0)
  const [menu,setMenu] = useState<HTMLElement>()
  const canvas = useRef<HTMLDivElement>(null)
  const pointer = useLocalPointer(canvas,currentPage(tab),workingSince)

  useEffect(()=>{
    // 用键盘选择「完成」不会触发菜单的外部指针事件。
    if (!enabled) setMenu(undefined)
  },[enabled])

  function patchTab(patch:Partial<BrowserTab>) {
    change({...session,tabs:tabs.map(item=>item===tab ? {...tab,...patch} : item)})
  }

  function visit(key:PageKey) {
    setMenu(undefined)
    setAddress(undefined)
    patchTab({history:[...tab.history.slice(0,tab.position+1),key],position:tab.position+1})
  }

  function navigate() {
    const input = address?.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/,'')
    if (!input) return
    if (input==='example.com') visit('example')
    else if (input==='iana.org'||input==='iana.org/help/example-domains') visit('details')
    else if (input==='rooms.qimu.example'||input.includes('会议室')) visit('rooms')
    else {
      toast('本地演示仅支持下列示例网页')
      visit('start')
    }
  }

  function closeTab(index:number) {
    if (tabs.length===1) return close()
    const remaining = tabs.filter((_,i)=>index!==i)
    change({...session,tabs:remaining,active:index<active?active-1:Math.min(active,remaining.length-1)})
  }

  return <div ref={canvas} className="web-canvas" aria-label="浏览器会话画布" data-enabled={enabled}>
    <div className="web-screen" inert={!enabled}>
      <div className="web-tabs" role="tablist" aria-label="网页标签">
        {tabs.map((item,i)=><div key={i} data-current={i===active}>
          <button role="tab" aria-selected={i===active} onClick={()=>change({...session,active:i})}>
            <Globe size={16}/><span>{pages[currentPage(item)].title}</span>
          </button>
          <button aria-label={'关闭标签页 '+pages[currentPage(item)].title} onClick={()=>closeTab(i)}><Icon name="close" size={15}/></button>
        </div>)}
        <button className="round" aria-label="新建标签页" title="新建标签页"
          onClick={()=>change({...session,tabs:[...tabs,newTab('start')],active:tabs.length})}>
          <Icon name="plus" size={18}/>
        </button>
      </div>
      <div className="web-toolbar">
        <button className="round" title="后退" aria-label="后退" disabled={!tab.position}
          onClick={()=>patchTab({position:tab.position-1})}><Icon name="back" size={18}/></button>
        <button className="round web-forward" title="前进" aria-label="前进" disabled={tab.position===tab.history.length-1}
          onClick={()=>patchTab({position:tab.position+1})}><Icon name="back" size={18}/></button>
        <button className="round" data-agent-target="reload" title="重新加载" aria-label="重新加载" onClick={()=>reload(version+1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
            <path d="M20 10a8.3 8.3 0 1 0 .2 5M20 4v6h-6"/>
          </svg>
        </button>
        <form onSubmit={event=>{event.preventDefault();navigate()}}>
          <Icon name="settings" size={16}/>
          <input data-agent-target="address" aria-label="浏览器地址" type="text" spellCheck={false} autoComplete="off"
            placeholder="输入演示网址" value={address??(url?domain:'')}
            onFocus={e=>e.currentTarget.select()} onChange={e=>setAddress(e.currentTarget.value)}
            onBlur={()=>setAddress(undefined)}
            onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();e.currentTarget.blur()}}}/>
        </form>
        <button className="round" title="浏览器菜单" aria-label="浏览器菜单" aria-expanded={enabled && !!menu}
          onClick={e=>setMenu(menu ? undefined : e.currentTarget)}><Icon name="list" size={20}/></button>
      </div>
      <div className="web-body" key={active+'-'+tab.position+'-'+version}>
        <DemoPage tab={tab} visit={visit} book={booking=>patchTab({booking})}/>
      </div>
    </div>
    {!enabled && <button className="web-shield" aria-label="只读预览" onClick={()=>toast(stopped?'任务已停止，仅供回看':'点击右上角「控制浏览器」后即可操作')}/>}
    {pointer && <AgentPointer {...pointer}/>}
    {enabled && menu && <Popover anchor={menu} close={()=>setMenu(undefined)}>
      <div className="menu-stamp">本地演示网页</div>
      <button onClick={()=>visit('example')}><Globe/>Example Domain</button>
      <button onClick={()=>visit('rooms')}><Icon name="room" size={18}/>查找会议室</button>
      {url && <button onClick={()=>{setMenu(undefined);copyText(url,toast)}}><Icon name="copy" size={18}/>复制当前网址</button>}
    </Popover>}
  </div>
}
