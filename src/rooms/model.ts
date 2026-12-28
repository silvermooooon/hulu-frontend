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

// The directory stays fixed for a session. A user's Agent can be renamed without rebuilding it.
const indexes = new WeakMap<Directory,{byId:Map<string,Person>; names:Set<string>}>()

function agentLabel(owner:Person, selfId:string, name:string) {
  return owner.id===selfId ? 'Your '+name : owner.name+"'s "+name
}

function directoryIndex(directory:Directory) {
  const cached = indexes.get(directory)
  if (cached) return cached
  const byId = new Map<string,Person>()
  const names = new Set<string>()
  for (const person of directory.people) {
    byId.set(person.id,person)
    byId.set(person.agentId,person)
    // An Agent alias such as @Quinn would also match the start of @Quinn Lin.
    for (const name of [person.name,agentLabel(person,directory.selfId,person.agentName)]) {
      const key = mentionKey(name)
      for (const end of key.matchAll(/\s|$/g)) names.add(key.slice(0,end.index))
    }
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
  const name = ai ? agentLabel(person,directory.selfId,mine ? agentName : person.agentName) : person.name
  return {
    id, name, ai, owner:person.id,
    tone: ai ? 'ai' : person.tone,
    mention: ai && mine && !names.has(mentionKey(agentName)) ? agentName : name,
    detail: ai ? agentLabel(person,directory.selfId,'Agent') : person.job,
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
  const agents = members.filter(m=>m.agent).length
  return `${members.length} member${members.length===1?'':'s'} · ${agents} Agent${agents===1?'':'s'}`
}

export function mentionKey(value:string) {
  return value.replaceAll('’',"'").toLowerCase()
}

export function mentionedAgents(text:string, entries:Speaker[]) {
  const mentions = text.split(/(?<![\w.])@/u).slice(1).map(mentionKey)
  if (!mentions.length) return []
  return entries.filter(p=>p.ai && [p.mention,p.name].some(name=>{
    const key = mentionKey(name)
    return mentions.some(part=>part.startsWith(key) && /^(?:$|[\s!?;:,…]|\.(?:\s|$))/.test(part.slice(key.length)))
  }))
}
