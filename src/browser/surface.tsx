import { createContext, useContext, useState, type ReactNode } from 'react'
import { useExtensions } from '../extensions'
import { Canvas, type CanvasControls } from './canvas'
import { currentPage, newTab, pages, type BrowserWindow, type PageKey } from './local'
import { DemoPage } from './pages'
import { status, type BrowserSession } from './session'

type Surfaces = {
  windows:Map<string,BrowserWindow>
  change:(id:string,value:BrowserWindow)=>void
}
const SurfaceContext = createContext<Surfaces | null>(null)

// The thumbnail and split view share a local canvas, including its tab history and form state.
export function BrowserSurfaces({children}:{children:ReactNode}) {
  const [windows,setWindows] = useState(()=>new Map<string,BrowserWindow>())
  function change(id:string,value:BrowserWindow) {
    setWindows(prev=>new Map(prev).set(id,value))
  }
  return <SurfaceContext.Provider value={{windows,change}}>{children}</SurfaceContext.Provider>
}

export function useBrowserSurface(session:BrowserSession, agentName:string) {
  const surfaces = useContext(SurfaceContext)
  const {browserSurface:Surface,browserPanel} = useExtensions()
  if (!surfaces) throw new Error('Browser preview requires BrowserSurfaces')
  const returned = session.phase==='done' && session.returned
  const label = returned ? 'Returned to '+agentName : status[session.phase]
  // A replacement panel must never advertise a simulated page as its live thumbnail.
  if (Surface || browserPanel) {
    const {url,title} = session
    const domain = url.replace(/^https?:\/\//i,'').split(/[/?#]/)[0] || title
    return {
      demo:false,
      page:{url,domain,title},title,label,
      thumbnail:Surface ? <Surface mode="thumbnail" {...{session,agentName}}/>
        : <div className="web-placeholder">{domain}</div>,
      render:(controls:CanvasControls)=>Surface && <Surface mode="panel" {...{session,agentName}} {...controls}/>,
    }
  }
  const key = (Object.keys(pages) as PageKey[]).find(key=>pages[key].url===session.url)
  const local = surfaces.windows.get(session.id)
  const view = local ?? {active:0,tabs:[newTab(key??'start')]}
  const tab = view.tabs[view.active]
  const page = pages[currentPage(tab)]
  return {
    demo:true,
    page,
    title:(local || key) && (returned || session.phase==='manual') ? page.title : session.title,
    label,
    thumbnail:<DemoPage tab={tab} visit={()=>{}} book={()=>{}}/>,
    render:(controls:CanvasControls)=><Canvas {...controls} session={view} stopped={session.phase==='stopped'}
      change={value=>surfaces.change(session.id,value)}/>,
  }
}
