import type { Source } from '../data/source'
import { attachmentRef, messageFiles, messageStamp, type AttachmentRef, type Thread } from '../chat/model'
import type { ChatFile } from '../files/model'

export type Section = 'Space' | 'Document' | 'Image' | 'Video' | 'Audio' | 'System file'
export type Resource = {
  id:string
  name:string
  kind:Section
  group:string
  color:string
  date:string
  created:number
  modified:number
  cover?:'bars'|'shapes'|'hills'
  parent?:string
  body?:string
}
export type LibraryRef = string | AttachmentRef
export type LibraryItem = Resource & {source?:AttachmentRef & {file:ChatFile}}

export function itemRef(item:LibraryItem):LibraryRef {
  if (!item.source) return item.id
  const {file:_,...ref} = item.source
  return ref
}

// This key is only for local lists and indexes; service calls receive the original reference.
export function libraryKey(ref:LibraryRef) {
  if (typeof ref==='string') return JSON.stringify([ref])
  const parts = [ref.threadId,ref.messageId]
  if (ref.fileId!==undefined) parts.push(ref.fileId)
  return JSON.stringify(parts)
}

export type LibraryState = {items:Resource[]; pinned:LibraryRef[]; recent:LibraryRef[]}
export type ResourceInput = {kind:'Space'|'Document'; name:string; group:string; body:string; parent?:string}
export type LibraryService = Source<LibraryState> & {
  recent: (target:LibraryRef)=>Promise<void>
  pin: (target:LibraryRef, pinned:boolean)=>Promise<void>
  create: (input:ResourceInput)=>Promise<Resource>
  remove: (ids:string[])=>Promise<void>
}

export function attachments(threads:Thread[]) {
  return threads.flatMap(thread=>thread.archived ? [] : thread.messages.flatMap(message=>
    messageFiles(message).map((file):LibraryItem=>{
      const type = (file.mimeType || file.blob?.type)?.split('/')[0]
      const kind = type==='image'?'Image':type==='video'?'Video':type==='audio'?'Audio':'Document'
      return {
        id:message.id,name:file.name,kind,group:thread.title,color:'#7199c0',
        date:messageStamp(message,', '),created:file.createdAt??0,modified:file.modifiedAt??file.createdAt??0,
        body:file.text,source:{...attachmentRef(thread.id,message,file),file},
      }
    })
  ))
}

export function asFile(item:LibraryItem, items:Resource[]):ChatFile {
  if (item.source) return item.source.file
  const body = item.kind==='Space'
    ? items.filter(doc=>doc.parent===item.id).map(doc=>'## '+doc.name+'\n\n'+doc.body).join('\n\n')
    : item.body
  return {name:item.name+'.md',text:'# '+item.name+'\n\n'+(body || '')}
}
