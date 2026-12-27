import { useMemo, useState } from 'react'
import type { Thread } from '../chat/model'
import { useSession, useSnapshot } from '../data/session'
import { workItems, type Resolution, type WorkItem } from './model'

export function useWork(threads:Thread[]) {
  const {work,chat,run} = useSession()
  const [key,open] = useState<string>()
  const entries = useSnapshot(work)
  const items = useMemo(()=>workItems(threads,entries),[threads,entries])
  const active = items.find(item=>item.key===key)
  const pendingCount = items.filter(item=>!item.result).length

  function resolve(item:WorkItem,result?:Resolution,note?:string,onSuccess?:()=>void) {
    const request = item.fromCard && result && result.kind!=='complete'
      ? chat.answer(item.threadId,item.messageId,item.id,result,note?.trim())
      : work.resolve(item.id,result,note?.trim())
    run(request,onSuccess)
    return request
  }

  return {items,pendingCount,active,open,resolve}
}

export type Work = ReturnType<typeof useWork>
