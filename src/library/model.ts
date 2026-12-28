import type { Source } from '../data/source'
import { messageStamp, type Thread } from '../chat/model'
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
type AttachmentRef = {threadId:string; messageId:string}
export type LibraryRef = string | AttachmentRef
export type LibraryItem = Resource & {source?:AttachmentRef & {file:ChatFile}}

export function itemRef(item:LibraryItem):LibraryRef {
  if (!item.source) return item.id
  const {threadId,messageId} = item.source
  return {threadId,messageId}
}

// This key is only for local lists and indexes; service calls receive the original reference.
export function libraryKey(ref:LibraryRef) {
  return JSON.stringify(typeof ref==='string'?[ref]:[ref.threadId,ref.messageId])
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
  return threads.flatMap(thread=>thread.messages.flatMap((m):LibraryItem[]=>{
    if (!m.file || thread.archived) return []
    const type = (m.file.mimeType || m.file.blob?.type)?.split('/')[0]
    const kind = type==='image'?'Image':type==='video'?'Video':type==='audio'?'Audio':'Document'
    return [{
      id:m.id,name:m.file.name,kind,group:thread.title,color:'#7199c0',
      date:messageStamp(m,', '),created:m.file.createdAt??0,modified:m.file.modifiedAt??m.file.createdAt??0,
      body:m.file.text,source:{threadId:thread.id,messageId:m.id,file:m.file},
    }]
  }))
}

export function asFile(item:LibraryItem, items:Resource[]):ChatFile {
  if (item.source) return item.source.file
  const body = item.kind==='Space'
    ? items.filter(doc=>doc.parent===item.id).map(doc=>'## '+doc.name+'\n\n'+doc.body).join('\n\n')
    : item.body
  return {name:item.name+'.md',text:'# '+item.name+'\n\n'+(body || '')}
}
