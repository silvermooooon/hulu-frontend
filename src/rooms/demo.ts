import type { Thread } from '../chat/conversations'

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
    id:'review', title:'产品体验评审', draft:{text:'',files:[]},
    room:{
      owner:'me', goal:'缩短新用户从进入工作台到创建首个任务的时间。',
      members:[{id:'me',agent:true},{id:'lin',agent:true},{id:'chen',agent:true}],
      pending:[], unread:true,
    },
    messages:[
      {id:'observation', role:'member', senderId:'lin', time:'10:12', divider:'今天 10:12', text:'昨天走查了首屏，5 位用户里有 3 位在找「跳过」。'},
      {id:'walkthrough', role:'member', senderId:'lin', time:'10:12', file:notes},
      {id:'responsive', role:'member', senderId:'chen', time:'10:14', text:'小屏上主按钮也被挤下去了，这块我来调。', reaction:'👍'},
      {id:'plan', role:'user', senderId:'me', time:'10:16', text:'@林清的Hulu 周五复测，建议重点看什么？'},
      {id:'suggestion', role:'agent', senderId:'bot-lin', time:'10:16', text:'先看用户能否自己找到「跳过」，再比较两版完成首次创建的用时。'},
      {id:'followup', role:'member', senderId:'lin', time:'10:18', text:'好，我把入口移到右上角，下午同步新版。'},
    ],
  },
  {
    id:'evaluation', title:'模型评估', draft:{text:'',files:[]},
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
