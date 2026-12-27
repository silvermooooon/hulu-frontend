import type { Draft, Message, Thread } from '../chat/model'
import { browserDemo, browserMessage } from './browser'
import { requestDemos, requestFor } from './requests'

const sampleMd = {
  name: '首屏复测记录单.md',
  text: `# 周五首屏复测

请参与者给自己建一条明天读模型发布说明的待办，附上原文链接。

- 记录**第一次点击**的位置和停顿时的原话。
- 用**小屏手机**确认「新建」是否需要滚动才能看到。
- 两版使用同一个任务，开始前清空上次的引导记录。

## 现场记录

| 版本 | 首次点击 | 用时 | 参与者原话 |
| --- | --- | --- | --- |
| 旧版 |  |  |  |
| 新版 |  |  |  |

从欢迎页出现开始计时，在 \`task_created\` 事件触发时停止。

\`\`\`ts
const seconds = (createdAt - openedAt) / 1000
\`\`\`

> 如果对方停住了，先问「你在找什么？」别提示「跳过」在哪儿。`
}

const sampleRtf = {
  name: '首屏走查摘录.rtf',
  text: String.raw`{\rtf1\ansi\ansicpg1252\cocoartf2761
{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
\paperw11900\paperh16840\margl1440\margr1440
\pard\tx720\tx1440\tx2160\pardirnatural\partightenfactor0
\f0\fs24 \cf0 \uc0 03 \u21495 \u12288 \u20171 \u32461 \u19968 \u23450 \u-30335 \u30475 \u23436 \u21527 \u-225 \par
05 \u21495 \u12288 \u25105 \u24448 \u19979 \u28369 \u20102 \u19968 \u19979 \u-244 \u25165 \u30475 \u21040 \u26032 \u24314 \u12290 }`
}

export const initialThreads: Thread[] = [
  {
    id: 'main', title: '主聊天',
    messages: [
      {id:'brief', day:'昨天', role:'user', time:'19:03', divider:'昨天 19:03', text:'周五复测首屏，怎么开场才不会提醒大家去点「跳过」？'},
      {id:'agenda', day:'昨天', role:'agent', time:'19:04', text:
        '## 开场就说这一句\n\n> 你想明天读这篇模型发布说明。请给自己建条待办，顺手附上链接。\n\n然后等对方自己操作，先记下**第一次点击**。\n\n1. 在欢迎页停了多久？\n2. 有没有往下滑才找到「新建」？\n3. 创建成功后，能找到刚才那条待办吗？\n\n两版都用 `task_created` 作为计时终点。\n\n```ts\nconsole.log("task_created", Date.now())\n```\n\n给参与者的原文链接 [Ling 3.3 Flash 发布说明](https://www.businesswire.com/news/home/20261225944009/en/Ant-Group-Open-Sources-Ling-3.3-flash-with-Major-Agentic-Gains-and-Up-to-2.75x-Throughput-at-the-Same-Model-Scale)'},
      {id:'ask', role:'user', time:'9:40', divider:'9:40', text:'做张周五现场用的记录单吧，两版放一起看。'},
      {id:'reply', role:'agent', time:'9:40', text:'旧版和新版各留了一行，最后一栏记原话。'},
      {id:'sample', role:'agent', time:'9:40', file:{...sampleMd,createdAt:5}},
      {id:'rich-text', role:'user', time:'9:41', file:{...sampleRtf,createdAt:6}},
      {id:'read', role:'user', time:'9:41', text:'上轮这两条反馈，能合在一起记吗？'},
      {id:'result', role:'agent', time:'9:41', reaction:'👍', text:'建议分开记。\n\n03 号问「介绍一定要看完吗？」可能没看到**跳过**。\n\n05 号说「我往下滑了一下，才看到新建。」这条要看**小屏布局**。'},
      {id:'like', role:'user', time:'9:42', reaction:'👍', text:'那我找林清看入口，和陈竹一起验小屏。先别发到群里。'},
      {id:'liked', role:'agent', time:'9:42', text:'好，记录单先留在这里。等你准备好再带去「产品体验评审」。'},
    ],
  },
  {
    id:'design', title:'封面构图',
    messages:[
      {id:'prompt', day:'昨天', role:'user', time:'16:30', divider:'昨天 16:30', text:'想给内部分享会做张封面。先给我一个文生图提示词，简洁一些。'},
      {id:'concept', day:'昨天', role:'agent', time:'16:30', text:'## 分享会封面\n\n> 两片半透明的玻璃在午后阳光里交叠，折射出一小束柔和的蓝光。浅灰背景，画面左侧留白。\n\n- **比例**　16:9，适合投屏\n- **构图**　主体放在右下方\n- **文字**　生成时不放标题，后续排版时再加\n\n如果要做竖版海报，可以把比例换成 `3:4`。'},
    ],
  },
  browserDemo,
  ...requestDemos,
]

export const requestsLike = /点.{0,3}赞/

export function response(draft: Draft, time: string): Message[] {
  const reply = (text: string): Message => ({id:crypto.randomUUID(), role:'agent', time, text})
  if (draft.files.length) {
    if (draft.text.startsWith('请根据「访谈提纲」') && draft.files[0].name==='访谈提纲.md') {
      return [reply(`## 周五复测安排

先约好剩下的 **2 位同事**，每人留 20 分钟。

1. **开场 3 分钟**，请对方回忆上次查找文件的经历。
2. **操作 12 分钟**，观察查找、核对和回复的全过程。
3. **回顾 5 分钟**，追问最费时的一步。

建议把两版原型的首次点击、查找用时和回退次数放在同一张表里。`)]
    }
    const names = draft.files.map(file => '「'+file.name+'」').join('、')
    return [reply('收到了'+names+'，点击文件卡片就能在旁边查看。')]
  }
  if (draft.text.startsWith('我们来讨论一下「')) {
    const steps = draft.text.split('\n').filter(line=>line.startsWith('• ')).map(line=>line.slice(2))
    if (steps.includes('和另外两位同事约定访谈时间')) return [reply(`建议今天先约好剩下的 **2 位同事**，给每人两个时段可选，每场预留 20 分钟。

周五复测时，重点记录三件事。

- 找到原文用了多久
- 第一次点击了哪里
- 返回聊天时有没有丢失阅读位置

把这两次的结果和前三次放在一起，挑出重复出现的问题，带到「产品体验评审」讨论。`)]
    if (steps.length) return [reply('先从「'+steps[0]+'」开始。确认谁来做、何时完成，再把结果记到这个目标下。')]
    return [reply('先确认这个目标达成时，应当能看到什么结果。接着选一件今天可以完成的事，把它添加到子目标里。')]
  }
  if (draft.text.startsWith('请帮我修改预定任务「')) return [reply('已记下你的调整建议。演示里可以在「任务和活动」暂停或启用预定任务，实际运行频率保持不变。')]
  const card = requestFor(draft.text,time)
  if (card) return [card]
  const rooms = /会议室|栖木|rooms\.qimu/i.test(draft.text)
  if (rooms || /浏览器|接管|打开.*网页|example\.com|browser/i.test(draft.text)) {
    return [reply(rooms ? '我来查看明天可用的会议室。你可以接管页面，自己选时间和房间。' :
      '我会用本地示例页演示浏览器接管。打开浏览器后，你可以随时控制页面。'),
      browserMessage(time,rooms?'rooms':'example','working')]
  }
  if (requestsLike.test(draft.text)) return [reply('已给这条消息点了赞。')]
  if (/发.*文件|测试文件|生成.*文档/.test(draft.text)) {
    return [reply('这是周五的首屏复测记录单，两版的记录在同一张表里。'),
      {id:crypto.randomUUID(), role:'agent', time, file:{...sampleMd,createdAt:Date.now()}}]
  }
  if (/markdown|代码|排版/i.test(draft.text)) {
    return [reply('## Markdown 示例\n\n这段文字包含**粗体**和 `行内代码`。\n\n- 先确认会议议题\n- 再整理待办清单\n\n```python\nprint("hello, Hulu")\n```\n\n> 重要结论可以单独放在引用里。')]
  }
  if (draft.quote) return [reply('看到了，我会接着你引用的这条消息聊。')]
  if (/你好|hello|^hi/i.test(draft.text)) return [reply('你好！今天想一起处理什么？')]
  return [reply('收到。需要我把这段讨论整理成一份 Markdown 文件吗？')]
}
