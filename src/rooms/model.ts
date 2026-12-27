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

export function speaker(directory:Directory, id:string, agentName:string) {
  const {selfId,people} = directory
  const person = people.find(p=>p.id===id || p.agentId===id)!
  const ai = id===person.agentId
  const mine = person.id===selfId
  const name = ai ? person.name+'的'+(mine ? agentName : person.agentName) : person.name
  const reserved = people.some(p=>p.name===agentName || p.name+'的'+p.agentName===agentName)
  return {
    id, name, ai, owner:person.id,
    tone: ai ? 'ai' : person.tone,
    mention: ai && mine && !reserved ? agentName : name,
    detail: ai ? person.name+'的 Agent' : person.job,
  }
}

export type Speaker = ReturnType<typeof speaker>

export function participants(directory:Directory, members:Member[], agentName:string) {
  return members.flatMap(({id, agent})=>{
    const person = speaker(directory,id,agentName)
    if (!agent) return [person]
    const {agentId} = directory.people.find(p=>p.id===id)!
    return [person, speaker(directory,agentId,agentName)]
  })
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
