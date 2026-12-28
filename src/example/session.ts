import { openDemo } from '../demo'
import type { HuluClient } from '../root'
import { exampleThreads, withHistory } from './history'
import { exampleWork } from './work'
import { exampleFiles } from './files'

export async function openExample(signal:AbortSignal,retry=false):Promise<HuluClient> {
  const client = await openDemo(signal,exampleThreads(retry))
  const {mainId} = client.chat.getSnapshot()
  return {
    ...client,chat:withHistory(client.chat,signal,retry),
    work:exampleWork(client.work,mainId,signal),files:exampleFiles(client,signal,retry),
  }
}
