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

function prompt(kind:ChatRequest['kind'], time:string):Message {
  const id = crypto.randomUUID()
  const card:ChatRequest = kind==='decision' ? {
    id,kind,
    title:'周报用哪种格式？',
    request:'选一种方式向项目组介绍首屏走查结果和周五复测安排。',
    choices:[
      {id:'brief',label:'简短摘要',effect:'把上轮发现和周五要复测的两点写成一段，方便发给项目组。'},
      {id:'report',label:'详细报告',effect:'逐条列出参与者原话、对应的改动和验证方法。'},
      {id:'visual',label:'图文并茂',effect:'把两版首屏放在一起，标出「跳过」和「新建」的位置。'},
    ],
  } : {
    id,kind,
    title:'模拟审批 · '+action,
    request:preview.map(field=>field.label+'　'+field.value).join('\n'),
    approval:{
      provider:'Gmail',icon:'gmail',simulated:true,action,
      description:'只记录审批结果，不会发送邮件。',
      receipts:{allow:'已模拟批准，邮件未发送。',deny:'已拒绝，邮件未发送。'},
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
    const choice = card.choices.find(option=>option.id===result.choiceId)
    return choice ? '我会'+choice.effect : '已记录你的选择。'
  }
  if (card.kind==='approval' && result.kind!=='choice' && card.approval.receipts) {
    return card.approval.receipts[result.kind]
  }
  return answerLabel(result,card.choices)+'。'
}
