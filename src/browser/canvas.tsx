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
    // Choosing Done with the keyboard does not trigger the menu's outside-pointer event.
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
    else if (input===pages.rooms.domain || input.includes('meeting room')) visit('rooms')
    else {
      toast('This local demo only supports the example pages listed here.')
      visit('start')
    }
  }

  function closeTab(index:number) {
    if (tabs.length===1) return close()
    const remaining = tabs.filter((_,i)=>index!==i)
    change({...session,tabs:remaining,active:index<active?active-1:Math.min(active,remaining.length-1)})
  }

  return <div ref={canvas} className="web-canvas" aria-label="Browser session canvas" data-enabled={enabled}>
    <div className="web-screen" inert={!enabled}>
      <div className="web-tabs" role="tablist" aria-label="Web tabs">
        {tabs.map((item,i)=><div key={i} data-current={i===active}>
          <button role="tab" aria-selected={i===active} onClick={()=>change({...session,active:i})}>
            <Globe size={16}/><span>{pages[currentPage(item)].title}</span>
          </button>
          <button aria-label={'Close tab '+pages[currentPage(item)].title} onClick={()=>closeTab(i)}><Icon name="close" size={15}/></button>
        </div>)}
        <button className="round" aria-label="New tab" title="New tab"
          onClick={()=>change({...session,tabs:[...tabs,newTab('start')],active:tabs.length})}>
          <Icon name="plus" size={18}/>
        </button>
      </div>
      <div className="web-toolbar">
        <button className="round" title="Back" aria-label="Back" disabled={!tab.position}
          onClick={()=>patchTab({position:tab.position-1})}><Icon name="back" size={18}/></button>
        <button className="round web-forward" title="Forward" aria-label="Forward" disabled={tab.position===tab.history.length-1}
          onClick={()=>patchTab({position:tab.position+1})}><Icon name="back" size={18}/></button>
        <button className="round" data-agent-target="reload" title="Reload" aria-label="Reload" onClick={()=>reload(version+1)}>
          <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
            <path d="M20 10a8.3 8.3 0 1 0 .2 5M20 4v6h-6"/>
          </svg>
        </button>
        <form onSubmit={event=>{event.preventDefault();navigate()}}>
          <Icon name="settings" size={16}/>
          <input data-agent-target="address" aria-label="Browser address" type="text" spellCheck={false} autoComplete="off"
            placeholder="Enter a demo URL" value={address??(url?domain:'')}
            onFocus={e=>e.currentTarget.select()} onChange={e=>setAddress(e.currentTarget.value)}
            onBlur={()=>setAddress(undefined)}
            onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();e.currentTarget.blur()}}}/>
        </form>
        <button className="round" title="Browser menu" aria-label="Browser menu" aria-expanded={enabled && !!menu}
          onClick={e=>setMenu(menu ? undefined : e.currentTarget)}><Icon name="list" size={20}/></button>
      </div>
      <div className="web-body" key={active+'-'+tab.position+'-'+version}>
        <DemoPage tab={tab} visit={visit} book={booking=>patchTab({booking})}/>
      </div>
    </div>
    {!enabled && <button className="web-shield" aria-label="Read-only preview" onClick={()=>toast(stopped?'Task stopped. Preview is read-only.':'Click "Control browser" in the upper-right to interact.')}/>}
    {pointer && <AgentPointer {...pointer}/>}
    {enabled && menu && <Popover anchor={menu} close={()=>setMenu(undefined)}>
      <div className="menu-stamp">Local demo pages</div>
      <button onClick={()=>visit('example')}><Globe/>Example Domain</button>
      <button onClick={()=>visit('rooms')}><Icon name="room" size={18}/>Find a meeting room</button>
      {url && <button onClick={()=>{setMenu(undefined);copyText(url,toast)}}><Icon name="copy" size={18}/>Copy current URL</button>}
    </Popover>}
  </div>
}
