import { createContext, useContext, useState, type ReactNode } from 'react'
import { Canvas, type CanvasControls } from './canvas'
import { currentPage, newTab, pages, type BrowserWindow, type PageKey } from './local'
import { DemoPage } from './pages'
import { status, type BrowserSession } from './session'

type Surfaces = {
  windows:Map<string,BrowserWindow>
  change:(id:string,value:BrowserWindow)=>void
}
const SurfaceContext = createContext<Surfaces | null>(null)

// 缩略图和分栏使用同一份本地画布，标签历史和表单内容不随聊天指令传出。
export function BrowserSurfaces({children}:{children:ReactNode}) {
  const [windows,setWindows] = useState(()=>new Map<string,BrowserWindow>())
  function change(id:string,value:BrowserWindow) {
    setWindows(prev=>new Map(prev).set(id,value))
  }
  return <SurfaceContext.Provider value={{windows,change}}>{children}</SurfaceContext.Provider>
}

export function useBrowserSurface(session:BrowserSession, agentName:string) {
  const surfaces = useContext(SurfaceContext)
  if (!surfaces) throw new Error('浏览器预览需要 BrowserSurfaces')
  const key = (Object.keys(pages) as PageKey[]).find(key=>pages[key].url===session.url)
  const local = surfaces.windows.get(session.id)
  const view = local ?? {active:0,tabs:[newTab(key??'start')]}
  const tab = view.tabs[view.active]
  const page = pages[currentPage(tab)]
  const returned = session.phase==='done' && session.returned
  return {
    page,
    title:(local || key) && (returned || session.phase==='manual') ? page.title : session.title,
    label:returned ? '已交还 '+agentName : status[session.phase],
    thumbnail:<DemoPage tab={tab} visit={()=>{}} book={()=>{}}/>,
    render:(controls:CanvasControls)=><Canvas {...controls} session={view} stopped={session.phase==='stopped'}
      change={value=>surfaces.change(session.id,value)}/>,
  }
}
