import { createSource } from '../data/source'
import type { Idea, Post, Preferences, SettingsService, WorkspaceService } from '../workspace/model'

const posts:Post[] = [
  {id:crypto.randomUUID(),author:'林清',area:'产品研发',date:'昨天 16:20',color:'#e4eae4',
    text:'本周的可用性访谈已整理好。三位同事都提到，希望直接从消息回到文件里被引用的那一段。',
    detail:'下周的原型会保留文件的阅读位置。点击引用时，先展开右侧文件，再标出原文，方便大家对照上下文。',
    thread:'review',message:'walkthrough'},
  {id:crypto.randomUUID(),author:'徐舟',area:'模型评估',date:'昨天 10:16',color:'#ede4d9',
    text:'给模型对比表补上了长文档摘要的样例。周一评审时，想和大家一起看一下数字和日期有没有遗漏。',
    detail:'两组模型会用同一批长文档。请先看一下评审里的耗时口径，确认是否要把排队时间单独列出来。',
    thread:'evaluation',message:'latency'},
  {id:crypto.randomUUID(),author:'陈竹',area:'设计协作',date:'12 月 25 日',color:'#e4e8f2',
    text:'消息里的文件预览已更新。长标题会保留文件类型，图片和文档的操作也统一到右上角了。',
    detail:'另外加了窄窗口样例。大家在笔记本上打开聊天和文档分栏时，可以一起看看工具栏的间距。',
    thread:'review',message:'responsive'},
]

const initialIdeas:Idea[] = [
  {id:crypto.randomUUID(),title:'让每次会议都有一份会前速读',note:'把上次的决定、待确认的问题和最新资料汇成一页。',marked:true},
  {id:crypto.randomUUID(),title:'在旁聊里试写，再带回主聊天',note:'选中一段讨论开个旁聊，只把定稿放回原来的对话。',marked:false},
  {id:crypto.randomUUID(),title:'给文件加一个「从上次读到的地方继续」',note:'重新打开长文档时，回到上次停留的标题。',marked:false},
]

export function demoWorkspace():WorkspaceService {
  const state = createSource({
    posts,ideas:initialIdeas,featured:{threadId:'main',messageId:'sample',date:'今天 9:40',text:'周五复测首屏时，用这张表对比两版的首次点击、完成用时和参与者原话。'},
  })
  return {
    ...state,
    async saveIdea(idea,id) {
      const data = state.getSnapshot()
      const ideas = id ? data.ideas.map(item=>item.id===id ? {...idea,id} : item)
        : [{...idea,id:crypto.randomUUID()},...data.ideas]
      state.set({...data,ideas})
    },
  }
}

export function demoSettings():SettingsService {
  const state = createSource<Preferences>({
    awake:'关',browser:'内置浏览器',web:'仅在需要时询问',taskRules:{},
    blocked:['财务系统'],connectors:['项目空间'],folders:{'项目资料':'只读','会议纪要':'允许编辑','设计资源':'无权访问'},
    status:'idle',color:'默认',enterToSend:true,
  })
  return {
    ...state,
    apps:['财务系统','通讯录','团队日历'],
    connectors:['项目空间','团队日历','企业邮箱'],
    async change(patch) { state.set({...state.getSnapshot(),...patch}) },
  }
}
