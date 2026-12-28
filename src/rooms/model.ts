export type Person = {
  id:string
  name:string
  tone:string
  job:string
  agentId:string
  agentName:string
}
export type Directory = {selfId:string; people:Person[]}
export type Member = {id:string; agent:boolean}
export type RoomInput = {title:string; goal:string; members:Member[]}
export type Pending = {id:string; senderId:string; requestId:string}
export type Room = {
  owner: string
  members: Member[]
  goal: string
  unread?: boolean
  pending: Pending[]
}

// 通讯录在会话内固定。自己的 Agent 昵称可以随时修改，显示名和提及名仍按调用时的值计算。
const indexes = new WeakMap<Directory,{byId:Map<string,Person>; names:Set<string>}>()

function directoryIndex(directory:Directory) {
  const cached = indexes.get(directory)
  if (cached) return cached
  const byId = new Map<string,Person>()
  const names = new Set<string>()
  for (const person of directory.people) {
    byId.set(person.id,person)
    byId.set(person.agentId,person)
    names.add(person.name)
    names.add(person.name+'的'+person.agentName)
  }
  const index = {byId,names}
  indexes.set(directory,index)
  return index
}

export function speaker(directory:Directory, id:string, agentName:string) {
  const {byId,names} = directoryIndex(directory)
  const person = byId.get(id)!
  const ai = id===person.agentId
  const mine = person.id===directory.selfId
  const name = ai ? person.name+'的'+(mine ? agentName : person.agentName) : person.name
  return {
    id, name, ai, owner:person.id,
    tone: ai ? 'ai' : person.tone,
    mention: ai && mine && !names.has(agentName) ? agentName : name,
    detail: ai ? person.name+'的 Agent' : person.job,
  }
}

export type Speaker = ReturnType<typeof speaker>

export function personalAgentName(directory:Directory, agentName:string) {
  const self = directoryIndex(directory).byId.get(directory.selfId)!
  return speaker(directory,self.agentId,agentName).name
}

export function hasAgent(members:Member[], ownerId:string) {
  return members.some(member=>member.id===ownerId && member.agent)
}

export function participants(directory:Directory, members:Member[], agentName:string) {
  const {byId} = directoryIndex(directory)
  const entries:Speaker[] = []
  for (const {id,agent} of members) {
    entries.push(speaker(directory,id,agentName))
    if (agent) entries.push(speaker(directory,byId.get(id)!.agentId,agentName))
  }
  return entries
}

export function counts(members:Member[]) {
  return members.length+' 人 · '+members.filter(m=>m.agent).length+' Agent'
}

export function mentionedAgents(text:string, entries:Speaker[]) {
  const mentions = text.split(/(?<![\w.])@/u).slice(1)
  if (!mentions.length) return []
  return entries.filter(p=>p.ai && mentions.some(part=>
    [p.mention,p.name].some(name=>part.startsWith(name) && /^(?:$|[\s，。！、？；：…!?;,:]|\.(?:\s|$))/.test(part.slice(name.length)))
  ))
}
