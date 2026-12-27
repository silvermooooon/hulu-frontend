import type { AgentData, AgentService, Activity, ApprovalRow, ByDate } from '../agent/model'
import { createSource } from '../data/source'
import { browserDemo } from './browser'

const history: [string, Activity[]][] = [
  ['昨天', [{
    title:'确认分享对比页给 Samuel', detail:'确认模型能力对比页的查看权限', time:'9:48',
    steps:[['核对分享范围','仅允许 Samuel 浏览「模型能力对比」页面。'],['查看批准结果','本次查看已获批准，未开放编辑权限。']],
    summary:'已确认本次分享范围。你可以在批准记录里查看授权详情。',
  }]],
  ['Dec 25', [{
    title:'创建选项列表', detail:'创建了选项列表，可供选择', time:'9:19',
    steps:[['提取备选方案','从评审讨论中找到了两种统计口径。'],['整理选项','单列排队时间，或将排队时间计入总耗时。']],
    summary:'已整理两种耗时统计方式，供项目组讨论。',
    origin:['evaluation','latency'],
  }]],
  ['Dec 24', [{
    title:'整理本周进度', detail:'汇总项目动态并整理成周报草稿', time:'18:05',
    steps:[['整理已完成事项','本周完成了五场可用性访谈。'],['标记待复测事项','小屏布局与引导入口需要在周五复测。']],
    summary:'已将访谈结论和下一步复测计划整理成周报草稿。',
    origin:['review','walkthrough'],
  }]],
]

const today: Activity[] = [
  {
    title:'在内置浏览器打开 example.com', detail:'在内置浏览器打开 example.com 首页', time:'10:25',
    origin:[browserDemo.id,browserDemo.messages.find(m=>m.browser)!.id],
    steps:[
      ['找到“example.com 浏览器接管”的 3 条记忆结果','已确认示例网址、使用内置浏览器和停在首页三项要求。'],
      ['已启动浏览器任务，打开 example.com','将打开首页的步骤交给子智能体 01，保留浏览器预览。'],
    ],
    childSteps:[
      ['已开始在内置浏览器打开 example.com','创建一个独立的浏览器标签页。'],
      ['在内置浏览器打开 example.com','在内置浏览器中打开了 example.com。\n\n- 使用 1 个标签页，完成打开页面和读取标题两项操作。\n- 页面标题为 Example Domain，状态正常。\n\n浏览器停在首页，等待你接管。'],
      ['报告内置浏览器打开 example.com','已将网页缩略图和预览入口放回原对话。'],
    ],
    summary:'example.com 首页已在内置浏览器中打开并停在首页，准备好让你接管操作。',
  },
  {
    title:'确认周五复测分工', detail:'林清看引导入口，陈竹核对小屏布局', time:'9:42', origin:['main','like'],
    steps:[['核对分工','两条反馈分别交给设计和前端核对。'],['确认分享范围','你想先留在主聊天里，我用 👍 回复了这条消息。']],
    summary:'记录单仍在个人工作区，未发送到「产品体验评审」。',
  },
  {
    title:'核对两条首屏反馈', detail:'对照《首屏走查摘录.rtf》里的参与者原话', time:'9:41', origin:['main','rich-text'],
    steps:[['03 号的反馈','「介绍一定要看完吗？」周五留意能否独自找到「跳过」。'],['05 号的反馈','「我往下滑了一下，才看到新建。」需要核对小屏上按钮的位置。']],
    summary:'分开记录跳过引导和找到新建按钮这两个环节，方便复测时判断哪处调整起了作用。',
  },
  {
    title:'准备周五首屏复测记录单', detail:'把两版首次创建任务的过程放在一张表里', time:'9:40', origin:['main','sample'],
    steps:[['拟定现场任务','请参与者为明天要读的文章创建待办，开场时不提示入口。'],['确定记录项','旧版和新版分别记录首次点击、完成用时和参与者原话。']],
    summary:'《首屏复测记录单.md》已放在主聊天里，可以先填旧版记录。',
  },
]

const approvals: ByDate<ApprovalRow> = [
  ['昨天', [
    ['分享对比页给 Samuel', '已批准', '9:48', '允许 Samuel 浏览「模型能力对比」页面，仅本次有效。'],
    ['将会议摘要发至项目空间', '已拒绝', '8:39', '会议摘要保留为个人草稿，未发布到项目空间。'],
  ]],
  ['Dec 25', [
    ['查看项目进度表', '已批准', '9:17', '只读访问「产品研发」空间中的本周进度表。'],
  ]],
]

export function demoAgent():AgentService {
  const state = createSource<AgentData>({
    profile:{
      name:'Hulu',status:'idle',
      persona:'我是你的工作助手，帮你梳理信息、跟进任务和整理文档。回复时先给出结论，再列出关键依据。',
      memory:'默认使用中文。周报按进展、风险和下一步计划整理。',
    },
    activities:[['今天',today],...history],approvals,
    schedules:[{id:'monitor',title:'Grok Bot Opus 5.5 上线监控',interval:'每30分钟',status:'paused',runs:[]}],
  })
  return {
    ...state,
    async change(patch) {
      const data = state.getSnapshot()
      state.set({...data,profile:{...data.profile,...patch}})
    },
    async schedule(id,status) {
      const data = state.getSnapshot()
      state.set({...data,schedules:data.schedules.map(task=>task.id===id?{...task,status}:task)})
    },
  }
}
