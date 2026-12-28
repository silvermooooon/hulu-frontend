import type { Agent } from '../agent/model'
import type { AttachmentRef } from '../chat/model'
import type { Source } from '../data/source'

export type Page = 'feed' | 'ideas' | 'goals' | 'spaces'
export type Visit = (id:string, message?:string) => void
export type Post = {
  id:string
  author:string
  area:string
  date:string
  color:string
  text:string
  detail:string
  thread:string
  message:string
}
export type FeaturedFile = AttachmentRef & {date:string; text:string}
export type Idea = {id:string; title:string; note:string; marked:boolean}
export type WorkspaceService = Source<{ideas:Idea[]; posts:Post[]; featured?:FeaturedFile}> & {
  saveIdea: (idea:Omit<Idea,'id'>, id?:string)=>Promise<void>
}

export type Preferences = {
  awake:string
  browser:string
  web:string
  taskRules:Record<string,string>
  blocked:string[]
  connectors:string[]
  folders:Record<string,string>
  status:Agent['status']
  color:string
  teamColor?:string
  enterToSend:boolean
}
export type SettingsService = Source<Preferences> & {
  apps: string[]
  connectors: string[]
  change: (patch:Partial<Preferences>)=>Promise<void>
}
