import type { HuluClient } from '../data/client'
import type { Attachment, ChatFile, FileService } from '../files/model'

export const reviewPlan:Attachment = {
  id:'friday-plan',name:'Friday retest plan.md',kind:'delivery',mimeType:'text/markdown',createdAt:9,
}
export const observationNotes:Attachment = {
  id:'observation-notes',name:'Observer notes.md',kind:'snapshot',mimeType:'text/markdown',createdAt:10,
  permissions:{download:false},
}

export function exampleFiles(client:HuluClient,signal:AbortSignal,retry:boolean):FileService {
  const originals = new Map<string,Blob>([
    [reviewPlan.id,new Blob(['# Friday retest\n\nCompare first clicks, time to create a task and visibility of **Skip**.\n\n- Reset the workspace between sessions.\n- Repeat on the smaller phone.'],{type:reviewPlan.mimeType})],
    [observationNotes.id,new Blob(['# Observer notes\n\n## Participant 03\n\n“Do I have to read the whole intro?”\n\n## Participant 05\n\n“I scrolled down a little before I saw New.”'],{type:observationNotes.mimeType})],
  ])
  let failPreview = retry
  let failUpload = retry

  async function wait(ms:number,request?:AbortSignal) {
    await new Promise(resolve=>setTimeout(resolve,ms))
    signal.throwIfAborted()
    request?.throwIfAborted()
  }

  function original(file:ChatFile) {
    // Off-page summaries omit content. Read the full demo session before falling back to stored uploads.
    const {threads,mainId} = client.chat.getSnapshot()
    const messages = threads.find(thread=>thread.id===mainId)!.messages
    for (const message of messages) {
      const source = message.file && (message.file.id ?? message.id)===file.id
        ? message.file : message.files?.find(item=>item.id===file.id)
      if (source?.blob) return source.blob
      if (source?.text!==undefined) return new Blob([source.text],{type:source.mimeType})
    }
    const data = file.id && originals.get(file.id)
    if (!data) throw new Error('File not found.')
    return data
  }

  return {
    async preview(file,request) {
      await wait(450,request)
      if (failPreview) {
        failPreview = false
        throw new Error('Sample preview unavailable.')
      }
      return original(file)
    },
    async download(file) {
      await wait(300)
      return original(file)
    },
    async saveCopy(file) {
      const text = await original(file).text()
      signal.throwIfAborted()
      await client.library.create({
        kind:'Document',name:file.name.replace(/\.md$/i,'')+' (copy)',body:text,group:'You',
      })
    },
    async upload(file,request,report) {
      for (const percent of [15,45,75,100]) {
        await wait(260,request)
        if (percent===75 && failUpload) {
          failUpload = false
          throw new Error('Sample upload interrupted.')
        }
        report(percent)
      }
      const id = crypto.randomUUID()
      originals.set(id,file)
      return {id,name:file.name,size:file.size,mimeType:file.type,kind:'workspace'}
    },
  }
}
