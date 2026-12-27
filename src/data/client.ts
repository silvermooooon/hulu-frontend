import type { AgentService } from '../agent/model'
import type { ChatService } from '../chat/model'
import type { LibraryService } from '../library/model'
import type { Directory } from '../rooms/model'
import type { GoalService, WorkService } from '../work/model'
import type { SettingsService, WorkspaceService } from '../workspace/model'

export type HuluClient = {
  directory: Directory
  chat: ChatService
  work: WorkService
  goals: GoalService
  agent: AgentService
  library: LibraryService
  workspace: WorkspaceService
  settings: SettingsService
}

// 一次登录对应一个实例。退出或卸载时 signal 取消该实例的后台工作。
export type OpenSession = (signal:AbortSignal)=>Promise<HuluClient>
