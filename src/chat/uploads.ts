import type { ChatFile, FileService } from '../files/model'
import { isTextFile } from '../files/preview'
import type { Drafts } from './conversations'

type Upload = ChatFile & {
  id:string
  blob:File
  controller:AbortController
  progress:number|'failed'
}

export function isUpload(file:ChatFile):file is Upload {
  return 'controller' in file
}

// Keep each upload in its draft slot so a thread change or a faster sibling cannot reorder files.
export function draftUploads(drafts:Drafts,threadId:string,service?:FileService) {
  const read = ()=>drafts.read(threadId).files
  const change = (files:ChatFile[])=>drafts.change(threadId,{files})

  function attach(files:FileList) {
    const incoming = Array.from(files,(blob):Upload=>({
      id:crypto.randomUUID(),name:blob.name,blob,controller:new AbortController(),progress:0,
    }))
    change([...read(),...incoming])
    incoming.forEach(start)
  }

  async function start(file:Upload) {
    const {id,blob,controller} = file
    const {signal} = controller
    function update(next:ChatFile | Upload) {
      if (signal.aborted) return
      change(read().map(item=>item.id===id ? next : item))
    }
    function report(progress:Upload['progress']) {
      update({...file,progress})
    }
    try {
      if (service?.upload) {
        update(await service.upload(blob,signal,report))
      } else {
        const text = isTextFile(blob.name,blob.type) ? await blob.text() : undefined
        update({id,blob,text,name:blob.name})
      }
    } catch {
      report('failed')
    }
  }

  return {
    attach,
    retry(file:Upload) {
      const next:Upload = {...file,progress:0}
      change(read().map(item=>item===file ? next : item))
      void start(next)
    },
    remove(file:ChatFile) {
      if (isUpload(file)) file.controller.abort()
      change(read().filter(item=>item!==file))
    },
  }
}
