import type { Message, Thread } from '../chat/conversations'

export const people = {
  me:   {name:'我',   tone:'blue',   job:'成员'},
  lin:  {name:'林清', tone:'mint',   job:'产品设计'},
  chen: {name:'陈竹', tone:'peach',  job:'前端开发'},
  xu:   {name:'徐舟', tone:'violet', job:'算法工程'},
  yu:   {name:'余可', tone:'gold',   job:'用户研究'},
  ye:   {name:'叶枫', tone:'rose',   job:'产品运营'},
}

export type PersonId = keyof typeof people
export type SenderId = PersonId | `bot-${PersonId}`
export type Member = {id: PersonId; agent: boolean}
export type RoomInput = {title: string; goal: string; members: Member[]}
export type Pending = {timer: number; senderId: SenderId; requestId: string}
export type Room = {
  owner: PersonId
  members: Member[]
  goal: string
  unread?: boolean
  pending: Pending[]
}

export function speaker(id: SenderId, agentName: string) {
  const owner = id.replace(/^bot-/, '') as PersonId
  const person = people[owner]
  const ai = owner !== id
  const name = ai ? person.name + '的' + (owner==='me' ? agentName : 'Hulu') : person.name
  const reserved = Object.values(people).some(p=>p.name===agentName || p.name+'的Hulu'===agentName)
  return {
    id, name, ai, owner,
    tone: ai ? 'ai' : person.tone,
    mention: id==='bot-me' && !reserved ? agentName : name,
    detail: ai ? person.name+'的 Agent' : person.job,
  }
}

export type Speaker = ReturnType<typeof speaker>

export function participants(members: Member[], agentName: string) {
  return members.flatMap(({id, agent})=>{
    const person = speaker(id,agentName)
    return agent ? [person, speaker(`bot-${id}`,agentName)] : [person]
  })
}

export function counts(members: Member[]) {
  return members.length+' 人 · '+members.filter(m=>m.agent).length+' Agent'
}

export function mentionedAgents(text: string, members: Member[], agentName: string) {
  const mentions = text.split(/(?<![\w.])@/u).slice(1)
  if (!mentions.length) return []
  return participants(members,agentName).filter(p=>p.ai && mentions.some(part=>
    [p.mention,p.name].some(name=>part.startsWith(name) && /^(?:$|[\s，。！、？；：…!?;,:]|\.(?:\s|$))/.test(part.slice(name.length)))
  ))
}

export function roomReply(thread: Thread, request: Message, agent: Speaker, time:string): Message {
  const quote = {id: request.id, author:'我', excerpt: request.text!}
  const file = thread.draft.files.at(-1) ?? thread.messages.slice().reverse().find(m=>m.file)?.file
  let text: string
  if (thread.draft.files.length) {
    text = '这条消息附带了「'+file!.name+'」。建议先标出需要大家确认的段落，再逐项讨论。'
  } else if (thread.id==='review') {
    text = agent.owner==='lin' ? '建议把「跳过」放在首屏右上角，下一轮重点看用户能否独立完成首次创建。'
      : agent.owner==='chen' ? '验收时可以补两种情况，首次进入显示引导，跳过后再次进入直接到工作台。'
      : '本轮先验证首屏引导。林清调整入口，陈竹核对小屏适配，周五再对照测试反馈。'
  } else if (thread.id==='evaluation') {
    text = '建议用同一批样本复测，把首字延迟和完整响应耗时分开记录，避免混入排队时间。'
  } else if (agent.owner==='lin') {
    text = '从使用体验看，可以先选一个最常见的场景，记录每一步的结果和遇到的问题。'
  } else if (agent.owner==='chen') {
    text = '从交付角度看，建议把讨论结论拆成可单独验收的小任务，每项注明负责人和依赖。'
  } else if (file) {
    text = '这间 Room 最近分享了「'+file.name+'」。可以先围绕这份资料列出待确认的问题，再分配负责人。'
  } else {
    text = thread.room!.goal ? '围绕「'+thread.room!.goal+'」，建议先约定本轮的验收标准，再确认负责人和时间。'
      : '这间 Room 还没有设置目标。建议先确认这次讨论要做的决定，再整理为待办。'
  }
  return {id:crypto.randomUUID(), role:'agent', senderId:agent.id, time, text, quote}
}
