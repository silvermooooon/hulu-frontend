import type { Message, Thread } from '../chat/model'
import { answerLabel, type Answer, type ChatRequest } from '../requests/model'

const mail = {
  recipient:'林清', to:'demo@example.invalid', subject:'首屏复测周报',
  body:'周五对照两版首次创建的用时，另记小屏能否直接看到「新建」。',
}
const action = '发送周报给'+mail.recipient
const preview = [
  {label:'收件人',value:mail.recipient+'（'+mail.to+'）',preview:true},
  {label:'主题',value:mail.subject,preview:true},
  {label:'正文',value:mail.body,preview:true},
]

const formats = [
  {
    id:'brief',label:'简短摘要',effect:'用一段话概括上轮发现和周五的复测安排。',
    body:'上轮走查中，5 人里有 3 人在欢迎页寻找「跳过」。小屏上还得往下滑才能看到「新建」。周五会用同一个任务对比两版的首次创建用时，重点看大家能否自己找到右上角的「跳过」，以及小屏能否直接看到「新建」。',
  },
  {
    id:'report',label:'详细报告',effect:'逐条列出参与者原话、对应的改动和验证方法。',
    body:`**首屏走查与周五复测**

1. **引导入口**　5 人里有 3 人在找「跳过」。03 号问「介绍一定要看完吗？」林清计划把入口移到右上角。复测时不提示位置，记录第一次点击。
2. **小屏布局**　05 号说「我往下滑了一下，才看到新建。」陈竹负责调整布局。复测时先看按钮是否在首屏，再记下是否需要滚动。

两版都请参与者创建一条明天读模型发布说明的待办，附上原文链接。从欢迎页出现开始计时，到 \`task_created\` 触发为止。`,
  },
  {
    id:'visual',label:'图文并茂',effect:'用流程和对照表标出两个停顿点，列出复测方法。',
    body:`**欢迎页 → 跳过引导 → 新建待办**

| 入口 | 上轮走查 | 周五复测 |
| --- | --- | --- |
| 跳过 | 5 人中有 3 人寻找入口 | 观察能否主动找到右上角的入口 |
| 新建 | 05 号往下滑后才看到按钮 | 检查小屏首屏能否显示按钮 |

旧版和新版各记一行，填入首次点击位置、创建用时和停顿时的原话。`,
  },
]

function prompt(kind:ChatRequest['kind'], time:string):Message {
  const id = crypto.randomUUID()
  const card:ChatRequest = kind==='decision' ? {
    id,kind,
    title:'周报用哪种格式？',
    request:'选一种方式向项目组介绍首屏走查结果和周五复测安排。',
    choices:formats.map(({id,label,effect})=>({id,label,effect})),
  } : {
    id,kind,
    title:'模拟审批 · '+action,
    request:preview.map(field=>field.label+'　'+field.value).join('\n'),
    approval:{
      provider:'Gmail',icon:'gmail',simulated:true,action,
      description:'只记录审批结果，不会发送邮件。',
      receipts:{allow:'已模拟批准，邮件未发送。',deny:'已拒绝，邮件未发送。'},
      detailsLabel:'技术详情',
      details:[
        ...preview,
        {label:'主机',value:'gmail'},
        {label:'方法',value:'users.messages.send'},
        {label:'路径',value:'/users.messages.send?target='+mail.to},
        {label:'政策',value:'connector.gmail.users.messages.send'},
      ],
    },
  }
  return {id:crypto.randomUUID(),role:'agent',time,card,
    text:card.kind==='decision' ? card.title : '周报已拟好，请核对收件人和正文。'}
}

export const requestDemos:Thread[] = [
  {
    id:'ask-format',title:'周报格式询问',
    messages:[
      {id:'week',role:'user',divider:'今天 10:28',time:'10:28',text:'这次周报要讲首屏走查和周五复测，先让我选一下格式。'},
      prompt('decision','10:28'),
    ],
  },
  {
    id:'mail-approval',title:'项目周报审批',
    messages:[
      {id:'send-report',role:'user',divider:'今天 10:31',time:'10:31',text:'给'+mail.recipient+'的「'+mail.subject+'」先走一遍审批，别真的发出去。'},
      prompt('approval','10:31'),
    ],
  },
]

export function requestFor(text:string,time:string) {
  if (/审批|批准|授权卡|发.{0,8}邮件/.test(text)) return prompt('approval',time)
  if (/询问|提问|选项卡|选择卡|问题卡|选择题|单选|问我|周报.*(格式|怎么写)/.test(text)) return prompt('decision',time)
}

export function receipt(card:ChatRequest, result:Answer) {
  if (card.kind==='decision' && result.kind==='choice') {
    return formats.find(option=>option.id===result.choiceId)?.body ?? '已记录你的选择。'
  }
  if (card.kind==='approval' && result.kind!=='choice' && card.approval.receipts) {
    return card.approval.receipts[result.kind]
  }
  return answerLabel(result,card.choices)+'。'
}
