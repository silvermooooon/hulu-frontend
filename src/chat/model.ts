import type { Source } from '../data/source'
import type { Attachment, ChatFile } from '../files/model'
import type { BrowserAction, BrowserSession } from '../browser/session'
import type { Answer, ChatRequest } from '../requests/model'
import type { Member, Room, RoomInput } from '../rooms/model'

export type MessageAction = {id:string; label:string; disabled?:boolean}

export type Message = {
  id: string
  role: 'user' | 'member' | 'agent'
  senderId?: string
  time?: string
  day?: string
  divider?: string
  text?: string
  file?: ChatFile
  files?: Attachment[]
  browser?: BrowserSession
  card?: ChatRequest
  reaction?: string
  quote?: Quote
  delivery?: 'sending' | 'saved' | 'queued' | 'processing' | 'completed' | 'stopped' | 'failed'
  deliveryLabel?: string
  actions?: MessageAction[]
}

export type Quote = { id: string; author: string; excerpt: string }
export type DraftContext = {id:string; label:string; kind?:string}
export type Draft = { text: string; files: ChatFile[]; quote?: Quote; context?:DraftContext }
export type AttachmentRef = {threadId:string; messageId:string; fileId?:string}
export type OpenAttachment = (threadId:string,messageId:string,fileId?:string)=>void
export type StartDiscussion = (title:string, text:string, file?:ChatFile)=>void
export type ChatControls = {
  canSend?: boolean
  canStop?: boolean
  stopTarget?: string
  sending?: boolean
  stopping?: boolean
}
export type HistoryRequest = 'earlier' | 'later' | 'latest' | {messageId:string}
export type HistoryResult = 'loaded' | 'deleted' | 'unavailable'
export type HistoryEntry = Omit<Message,'text'|'quote'|'reaction'|'browser'|'divider'|'delivery'|'deliveryLabel'|'actions'> & {excerpt?:string}
export type ThreadHistory = {
  hasEarlier?: boolean
  hasLater?: boolean
  // Ordered summaries let other views find off-page items without loading the conversation.
  index?: HistoryEntry[]
}
export type Thread = {
  id: string
  title: string
  messages: Message[]
  room?: Room
  archived?: boolean
  phase?: 'thinking' | 'working' | 'done'
  controls?: ChatControls
  history?: ThreadHistory
}

export type ChatState = {threads:Thread[]; mainId:string; selected:string}
export type ChatService = Source<ChatState> & {
  // Publish the updated message window before resolving a successful load.
  loadHistory?: (threadId:string, request:HistoryRequest, signal:AbortSignal)=>Promise<HistoryResult>
  select: (id:string)=>void
  create: (input?:RoomInput | {title:string})=>Promise<string>
  rename: (threadId:string, title:string, goal?:string)=>Promise<void>
  members: (threadId:string, members:Member[])=>Promise<void>
  archive: (threadId:string, archived:boolean)=>Promise<void>
  send: (threadId:string, draft:Draft)=>Promise<void>
  performMessageAction?: (threadId:string, messageId:string, actionId:string)=>Promise<void>
  stop: (threadId:string, replyId?:string, stopTarget?:string)=>Promise<void>
  answer: (threadId:string, messageId:string, requestId:string, result:Answer, note?:string)=>Promise<void>
  remove: (threadId:string, messageId:string)=>Promise<void>
  react: (threadId:string, messageId:string, reaction?:string)=>Promise<void>
  editFile: (threadId:string, messageId:string, text:string)=>Promise<void>
  editAttachment?: (target:AttachmentRef, text:string)=>Promise<void>
  removeAttachment?: (target:AttachmentRef)=>Promise<void>
  controlBrowser: (threadId:string, sessionId:string, action:BrowserAction)=>Promise<void>
}

export function messageFiles(message:Message):ChatFile[] {
  return message.files ?? (message.file ? [message.file] : [])
}

export function attachmentRef(threadId:string,message:Message,file:ChatFile):AttachmentRef {
  return message.files ? {threadId,messageId:message.id,fileId:file.id} : {threadId,messageId:message.id}
}

export function messageFile(message:Message|undefined,fileId?:string) {
  if (!message) return
  if (fileId===undefined) return message.files?.[0] ?? message.file
  return message.files?.find(file=>file.id===fileId)
}

export function messageTitle(message:Message) {
  return message.text || messageFiles(message).map(file=>file.name).join(', ') || message.card?.title || message.browser?.title || ''
}

export function messageStamp({day,time}:Message,separator=' ') {
  return [day,time].filter(Boolean).join(separator)
}
