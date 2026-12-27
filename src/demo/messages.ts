import type { Draft, Message, Thread } from '../chat/model'
import { browserDemo, browserMessage } from './browser'
import { requestDemos, requestFor } from './requests'

const sampleMd = {
  name: '测试文件.md',
  text: `# 测试文件

这是一个用于观察对话中文件展示效果的测试文件。

- 发送时间：2026-12-27 00:40 CST
- 格式：Markdown
- 用途：检查文件卡片的预览、打开和下载效果

## 一小段正文

如果你能看到这段文字的渲染，说明 Markdown 预览正常。标题、列表、粗体 **测试**、代码 \`inline code\` 都应该能正确显示。

\`\`\`python
print("hello, 米糊")
\`\`\`

> 引用块测试：文件展示效果观察中。`
}

const sampleRtf = {
  name: 'Muse.rtf',
  text: String.raw`{\rtf1\ansi\ansicpg1252\cocoartf2761
{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
\paperw11900\paperh16840\margl1440\margr1440
\pard\tx720\tx1440\tx2160\pardirnatural\partightenfactor0
\f0\fs24 \cf0 Muse \uc0\u23545 \u-29731 \u19978 \u20256 \u27979 \u-29739 \
\
\u-28711 \u26159 \u19968 \u20221 \u29992 \u20110 \u-30270 \u23519 \u25991 \u20214 \u19978 \u20256 \u21644 \u23545 \u-29731 \u23637 \u31034 \u30340 \u27979 \u-29739 \u25991 \u26723 \u12290 }`
}

export const initialThreads: Thread[] = [
  {
    id: 'main', title: '主聊天',
    messages: [
      {id:'brief', day:'昨天', role:'user', time:'19:03', divider:'12月26日 19:03', text:'明天的模型评审，帮我列几个需要确认的问题。'},
      {id:'agenda', day:'昨天', role:'agent', time:'19:04', text:
        '## 评审提纲\n\n建议先对齐**评估条件**，再讨论模型表现。\n\n1. 两次测试是否使用同一份样本？\n2. 响应时间包含排队时间吗？\n3. 长文档的成本和准确率如何比较？\n\n> 每组数据都要标明硬件配置和上下文长度。\n\n记录里可以用 `sample_id` 关联样本和结果。\n\n```python\nprint("ready")\n```\n\n一手来源：\nhttps://www.businesswire.com/news/home/20261225944009/en/Ant-Group-Open-Sources-Ling-3.3-flash-with-Major-Agentic-Gains-and-Up-to-2.75x-Throughput-at-the-Same-Model-Scale'},
      {id:'ask', role:'user', time:'0:40', divider:'0:40', text:'请给我发送一个测试文件，用于观察对话中的文件展示效果。'},
      {id:'reply', role:'agent', time:'0:40', text:'测试文件来了，看看展示效果如何。'},
      {id:'sample', role:'agent', time:'0:40', file:{...sampleMd,createdAt:5}},
      {id:'rich-text', role:'user', time:'0:41', file:{...sampleRtf,createdAt:6}},
      {id:'read', role:'user', time:'0:41', text:'请查看这个测试文件。'},
      {id:'result', role:'agent', time:'0:41', reaction:'👍', text:'看到了，内容是：\n\n「Muse 对话上传测试\n\n这是一份用于观察文件上传和对话展示的测试文档。」\n\nRTF 格式我这边能正常读取。'},
      {id:'like', role:'user', time:'0:42', reaction:'👍', text:'请给这条消息点个赞，用于观察消息反应在对话中的展示。'},
      {id:'liked', role:'agent', time:'0:42', text:'点好了，看看展示效果。'},
    ],
  },
  {
    id:'design', title:'文生图测试',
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
  if (requestsLike.test(draft.text)) return [reply('点好了，看看展示效果。')]
  if (/发.*文件|测试文件|生成.*文档/.test(draft.text)) {
    return [reply('测试文件来了，看看展示效果如何。'),
      {id:crypto.randomUUID(), role:'agent', time, file:{...sampleMd,createdAt:Date.now()}}]
  }
  if (/markdown|代码|排版/i.test(draft.text)) {
    return [reply('## Markdown 示例\n\n这段文字包含**粗体**和 `行内代码`。\n\n- 先确认会议议题\n- 再整理待办清单\n\n```python\nprint("hello, Hulu")\n```\n\n> 重要结论可以单独放在引用里。')]
  }
  if (draft.quote) return [reply('看到了，我会接着你引用的这条消息聊。')]
  if (/你好|hello|^hi/i.test(draft.text)) return [reply('你好！今天想一起处理什么？')]
  return [reply('收到。需要我把这段讨论整理成一份 Markdown 文件吗？')]
}
