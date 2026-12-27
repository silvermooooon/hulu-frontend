import type { Goal, GoalService, WorkEntry, WorkService } from '../work/model'
import { createSource } from '../data/source'

const initialWork: WorkEntry[] = [
  {
    id:'small-screen', kind:'task', title:'复核小屏上的主按钮位置',
    author:'陈竹', threadId:'review', messageId:'responsive', due:'今天 16:00',
    request:'陈竹调整布局后，在小屏手机上打开欢迎页，确认无需滚动就能看到「创建任务」。',
  },
  {
    id:'interviews', kind:'task', title:'整理周五复测的访谈提纲',
    due:'明天 10:00',
    request:'列出首次创建任务的关键步骤，给每一步留出记录用时和用户原话的位置。',
  },
  {
    id:'share-notes', kind:'approval', simulated:true, title:'将《首屏体验走查.md》分享给项目组',
    author:'林清', threadId:'review', messageId:'walkthrough', due:'今天 17:00',
    request:'想在周五复测前，让项目组先读一下上轮走查的观察记录。',
    scope:'项目组内未加入 Room 的同事也将能查看文档。所有人仅可阅读，组外成员无法访问。',
  },
  {
    id:'queue-time', kind:'decision', title:'复测报告是否单列排队时间？',
    author:'徐舟', threadId:'evaluation', messageId:'latency', due:'明天 12:00',
    request:'两组模型将用同一批样本复测。报告会记录首字延迟和完整响应耗时，需要先统一排队时间的统计口径。',
    choices:[
      {id:'separate',label:'单列排队时间', effect:'另列排队时长，便于比较模型本身的速度。需要补采请求开始执行的时间。'},
      {id:'total',label:'计入总耗时', effect:'沿用现有记录，直接反映用户等待时间。高峰期的排队会影响模型对比。'},
    ],
  },
]

const goals:Goal[] = [
  {id:'interviews', category:'追踪', title:'完成第一轮协作体验访谈', note:'本周五前 · 已访谈 3 位同事，还有 2 位待约'},
  {id:'guide', parent:'interviews', category:'追踪', title:'整理访谈提纲并完成前三次访谈', done:true},
  {id:'meetings', parent:'interviews', category:'追踪', title:'和另外两位同事约定访谈时间'},
  {id:'review', parent:'interviews', category:'追踪', title:'归纳高频问题，发给产品组评审'},
  {id:'samples', category:'目标', title:'选定长文档摘要的评估样本', note:'下周一前 · 和 Samuel 一起评审'},
  {id:'collect', parent:'samples', category:'目标', title:'从周报、会议纪要和复盘中各选两份样本'},
  {id:'check', parent:'samples', category:'目标', title:'核对样本中的数字和日期'},
  {id:'weekly', category:'目标', title:'整理产品组本周进展', note:'周报草稿已整理', done:true},
]

export function demoWork():WorkService {
  const state = createSource(initialWork)
  return {
    ...state,
    async add(input) {
      const entries = state.getSnapshot()
      if (entries.some(e=>e.threadId===input.threadId && e.messageId===input.messageId)) return
      state.set([{...input,id:crypto.randomUUID(),kind:'task'},...entries])
    },
    async resolve(id,result,note) {
      state.set(state.getSnapshot().map(e=>e.id===id?{...e,result,note}:e))
    },
  }
}

export function demoGoals():GoalService {
  const state = createSource(goals)
  return {
    ...state,
    async create(input) {
      const item = {...input,id:crypto.randomUUID()}
      const list = state.getSnapshot()
      state.set(item.parent?[...list,item]:[item,...list])
    },
    async update(id,patch) {
      state.set(state.getSnapshot().map(item=>item.id===id?{...item,...patch}:item))
    },
    async remove(id) {
      state.set(state.getSnapshot().filter(item=>item.id!==id && item.parent!==id))
    },
  }
}
