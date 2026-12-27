import type { Draft, Message, Thread } from '../chat/model'
import type { Directory, Speaker } from '../rooms/model'

const people = {
  me:   {name:'我',   tone:'blue',   job:'成员'},
  lin:  {name:'林清', tone:'mint',   job:'产品设计'},
  chen: {name:'陈竹', tone:'peach',  job:'前端开发'},
  xu:   {name:'徐舟', tone:'violet', job:'算法工程'},
  yu:   {name:'余可', tone:'gold',   job:'用户研究'},
  ye:   {name:'叶枫', tone:'rose',   job:'产品运营'},
}

export const directory:Directory = {
  selfId:'me',
  people:Object.entries(people).map(([id,person])=>({...person,id,agentId:'bot-'+id,agentName:'Hulu'})),
}

const notes = {
  name: '首屏体验走查.md',
  text: `# 首屏体验走查

本轮关注首次创建任务时的引导体验。

## 测试观察

- 5 位参与者中有 3 位在欢迎页寻找跳过入口。
- 小屏上主按钮需要滚动才能看到。
- 完成首次创建后，参与者都能找到自己的任务。

## 周五复测

对照调整前后的首次创建时间，记录卡住的位置和用户原话。`
}

export const initialRooms: Thread[] = [
  {
    id:'review', title:'产品体验评审',
    room:{
      owner:'me', goal:'缩短新用户从进入工作台到创建首个任务的时间。',
      members:[{id:'me',agent:true},{id:'lin',agent:true},{id:'chen',agent:true}],
      pending:[], unread:true,
    },
    messages:[
      {id:'observation', role:'member', senderId:'lin', time:'10:12', divider:'今天 10:12', text:'昨天走查了首屏，5 位用户里有 3 位在找「跳过」。'},
      {id:'walkthrough', role:'member', senderId:'lin', time:'10:12', file:{...notes,createdAt:7}},
      {id:'responsive', role:'member', senderId:'chen', time:'10:14', text:'小屏上主按钮也被挤下去了，这块我来调。', reaction:'👍'},
      {id:'plan', role:'user', senderId:'me', time:'10:16', text:'@林清的Hulu 周五复测，建议重点看什么？'},
      {id:'suggestion', role:'agent', senderId:'bot-lin', time:'10:16', text:'先看用户能否自己找到「跳过」，再比较两版完成首次创建的用时。'},
      {id:'followup', role:'member', senderId:'lin', time:'10:18', text:'好，我把入口移到右上角，下午同步新版。'},
    ],
  },
  {
    id:'evaluation', title:'模型评估',
    room:{
      owner:'xu', goal:'统一测试样本和耗时口径，完成本周模型对比。',
      members:[{id:'xu',agent:true},{id:'me',agent:false},{id:'chen',agent:false}],
      pending:[],
    },
    messages:[
      {id:'sample-set', role:'user', senderId:'me', time:'09:32', divider:'今天 09:32', text:'长文档样本已经补齐。这次两组都跑同一批，方便对照。'},
      {id:'latency', role:'member', senderId:'xu', time:'09:35', text:'耗时要不要把排队时间单独列出来？'},
      {id:'benchmark', role:'member', senderId:'chen', time:'09:37', text:'可以，我给报告加两列，分别记录首字延迟和完整响应耗时。'},
    ],
  },
]

export function roomReply(thread: Thread, draft: Draft, request: Message, agent: Speaker, time:string): Message {
  const quote = {id: request.id, author:'我', excerpt: request.text!}
  const file = draft.files.at(-1) ?? thread.messages.slice().reverse().find(m=>m.file)?.file
  let text: string
  if (draft.files.length) {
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
