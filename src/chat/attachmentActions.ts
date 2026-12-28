import { fileAccess, type ChatFile } from '../files/model'
import { attachmentRef, type ChatService, type Message, type Thread } from './model'

export function attachmentActions(chat:ChatService,thread:Thread,message?:Message,file?:ChatFile) {
  if (!file || !message) return {}
  const {editAttachment,removeAttachment} = chat
  const target = attachmentRef(thread.id,message,file)
  const access = fileAccess(file)
  const owner = !thread.room || message.role==='user'
  const legacy = !message.files
  const standalone = legacy && !message.text && !message.card && !message.browser
  const edit = editAttachment ? (text:string)=>editAttachment(target,text)
    : legacy ? (text:string)=>chat.editFile(thread.id,message.id,text) : undefined
  // A message-only API can safely remove a legacy file only when it is the whole message.
  const remove = removeAttachment ? ()=>removeAttachment(target)
    : standalone ? ()=>chat.remove(thread.id,message.id) : undefined
  return {
    edit:access.edit && (owner || file.permissions?.edit) ? edit : undefined,
    remove:access.delete && (owner || file.permissions?.delete) ? remove : undefined,
  }
}
