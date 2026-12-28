import type { Thread } from '../chat/model'
import type { HuluClient } from '../data/client'
import { demoAgent } from './agent'
import { demoChat } from './chat'
import { demoLibrary } from './library'
import { directory } from './rooms'
import { demoGoals, demoWork } from './work'
import { demoSettings, demoWorkspace } from './workspace'

export async function openDemo(signal:AbortSignal,seed?:Thread[]):Promise<HuluClient> {
  const agent = demoAgent()
  return {
    directory,agent,
    chat:demoChat(signal,directory,()=>agent.getSnapshot().profile.name,seed),
    work:demoWork(),
    goals:demoGoals(),
    library:demoLibrary(),
    workspace:demoWorkspace(),
    settings:demoSettings(),
  }
}
