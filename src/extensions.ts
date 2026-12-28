import { createContext, useContext, type ComponentProps, type ComponentType, type ReactNode } from 'react'
import type { AgentPanel } from './agent/panel'
import type { CanvasControls } from './browser/canvas'
import type { BrowserPanel } from './browser/panel'
import type { BrowserSession } from './browser/session'
import type { DraftContext, Thread } from './chat/model'
import type { FileView } from './files/files'
import type { Library } from './library/library'
import type { WorkItem } from './work/model'
import type { Work } from './work/useWork'
import type { WorkPage } from './work/work'
import type { Visit } from './workspace/model'

type WorkNavigation = {
  work: Work
  visit: Visit
  close: ()=>void
  followUp: (text:string, context?:DraftContext)=>void
}

export type HuluExtensionProps = {
  workPage: ComponentProps<typeof WorkPage> & {
    threads: Thread[]
    visit: Visit
    toast: (text:string)=>void
    children: ReactNode
  }
  workDetail: WorkNavigation & {
    item: WorkItem
    threads: Thread[]
    toast: (text:string)=>void
    children: ReactNode
  }
  recentWork: WorkNavigation & {main:Thread}
  libraryPage: ComponentProps<typeof Library>
  fileViewer: ComponentProps<typeof FileView>
  agentPanel: ComponentProps<typeof AgentPanel>
  browserPanel: ComponentProps<typeof BrowserPanel>
  browserSurface: {session:BrowserSession;agentName:string} & (
    | {mode:'thumbnail'}
    | ({mode:'panel'} & CanvasControls)
  )
}

export type HuluExtensions = {
  [K in keyof HuluExtensionProps]?: ComponentType<HuluExtensionProps[K]>
}

export const ExtensionContext = createContext<HuluExtensions>({})

export function useExtensions() {
  return useContext(ExtensionContext)
}
