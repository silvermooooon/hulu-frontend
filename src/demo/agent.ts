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
    title:'点赞消息观察对话展示', detail:'点赞消息并观察对话展示', time:'0:42', origin:['main','like'],
    steps:[['找到指定消息','已定位到主聊天里请求点赞的消息。'],['添加心情','在气泡右下方添加了 👍。']],
    summary:'已为指定消息点赞。',
  },
  {
    title:'查看测试文件展示效果', detail:'读取 Muse.rtf 测试文件，查看展示效果', time:'0:41', origin:['main','rich-text'],
    steps:[['读取附件','已识别到富文本文件 Muse.rtf。'],['提取正文','Muse 对话上传测试\n\n这是一份用于观察文件上传和对话展示的测试文档。']],
    summary:'已读取 Muse.rtf 并在主聊天里回复了正文。',
  },
  {
    title:'发送测试文件观察文件展示', detail:'生成 Markdown 测试文件', time:'0:40', origin:['main','sample'],
    steps:[['整理示例内容','准备了标题、列表、粗体、行内代码、代码块和引用。'],['生成测试文件.md','已生成 Markdown 文件和正文缩略图，可在主聊天中打开。']],
    summary:'测试文件.md 已放入主聊天。打开文件卡可以查看完整排版。',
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
