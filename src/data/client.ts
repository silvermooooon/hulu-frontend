import type { AgentService } from '../agent/model'
import type { ChatService } from '../chat/model'
import type { FileService } from '../files/model'
import type { LibraryService } from '../library/model'
import type { Directory } from '../rooms/model'
import type { GoalService, WorkService } from '../work/model'
import type { SettingsService, WorkspaceService } from '../workspace/model'

export type HuluClient = {
  directory: Directory
  chat: ChatService
  files?: FileService
  work: WorkService
  goals: GoalService
  agent: AgentService
  library: LibraryService
  workspace: WorkspaceService
  settings: SettingsService
}

// Each sign-in creates an instance. Aborting the signal cancels its background work on logout or unmount.
export type OpenSession = (signal:AbortSignal)=>Promise<HuluClient>
