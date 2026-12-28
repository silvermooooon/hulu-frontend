import { openDemo } from '../demo'
import type { OpenSession } from '../root'
import { exampleWork } from './work'

export const openExample:OpenSession = async signal=>{
  const client = await openDemo(signal)
  const {mainId} = client.chat.getSnapshot()
  return {...client,work:exampleWork(client.work,mainId,signal)}
}
