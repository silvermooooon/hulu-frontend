import type { OpenSession } from '../data/client'
import { demoAgent } from './agent'
import { demoChat } from './chat'
import { demoLibrary } from './library'
import { directory } from './rooms'
import { demoGoals, demoWork } from './work'
import { demoSettings, demoWorkspace } from './workspace'

export const openDemo:OpenSession = async signal=>{
  const agent = demoAgent()
  return {
    directory,agent,
    chat:demoChat(signal,directory,()=>agent.getSnapshot().profile.name),
    work:demoWork(),
    goals:demoGoals(),
    library:demoLibrary(),
    workspace:demoWorkspace(),
    settings:demoSettings(),
  }
}
