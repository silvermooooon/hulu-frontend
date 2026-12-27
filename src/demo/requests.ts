import type { Message, Thread } from '../chat/model'
import { answerLabel, type Answer, type ChatRequest } from '../requests/model'

const mail = {to:'demo@example.invalid', subject:'项目周报', body:'本周进度正常。'}

function prompt(kind:ChatRequest['kind'], time:string):Message {
  const id = crypto.randomUUID()
  const card:ChatRequest = kind==='decision' ? {
    id,kind,
    title:'周报用哪种格式？',
    request:'选择一种格式，助手会在原对话里确认你的选择。',
    choices:[
      {id:'brief',label:'简短摘要',effect:'用几句话交代进度和下一步。'},
      {id:'report',label:'详细报告',effect:'逐项整理成果、风险和计划。'},
      {id:'visual',label:'图文并茂',effect:'用图表配合文字展示关键数据。'},
    ],
  } : {
    id,kind,
    title:'向 '+mail.to+' 发送「'+mail.subject+'」',
    request:'收件人 '+mail.to+'\n主题「'+mail.subject+'」\n正文「'+mail.body+'」\n\n仅记录本次演示的授权选择，不会发送邮件。',
    approval:{
      provider:'Gmail',icon:'gmail',
      action:'向'+mail.to+'发送一封新邮件',
      description:'向 '+mail.to+' 发送主题为「'+mail.subject+'」、内容为「'+mail.body+'」的邮件',
      details:[
        {label:'主机',value:'gmail'},
        {label:'方法',value:'users.messages.send'},
        {label:'路径',value:'/users.messages.send?target='+mail.to},
        {label:'政策',value:'connector.gmail.users.messages.send'},
      ],
    },
  }
  return {id:crypto.randomUUID(),role:'agent',time,card,
    text:card.kind==='decision' ? card.title : '我来发起邮件预审批，只申请，不发送。'}
}

export const requestDemos:Thread[] = [
  {
    id:'ask-format',title:'周报格式询问',
    messages:[
      {id:'week',role:'user',divider:'今天 10:28',time:'10:28',text:'先让我选一下周报格式，简短摘要、详细报告、图文并茂都可以。'},
      prompt('decision','10:28'),
    ],
  },
  {
    id:'mail-approval',title:'项目周报审批',
    messages:[
      {id:'send-report',role:'user',divider:'今天 10:31',time:'10:31',text:'帮我申请向 '+mail.to+' 发送一封主题为「'+mail.subject+'」、内容为「'+mail.body+'」的邮件。先给我审批，不要实际发送。'},
      prompt('approval','10:31'),
    ],
  },
]

export function requestFor(text:string,time:string) {
  if (/审批|批准|授权卡|发.{0,8}邮件/.test(text)) return prompt('approval',time)
  if (/询问|提问|选项卡|选择卡|问题卡|选择题|单选|问我|周报.*(格式|怎么写)/.test(text)) return prompt('decision',time)
}

export function receipt(card:ChatRequest, result:Answer) {
  if (card.kind==='decision') return '好的，选了「'+answerLabel(result,card.choices)+'」。'
  return (result.kind==='allow' ? '已获允许' : '已收到拒绝')+'。'+card.title+'的审批结果已记录。\n\n本次演示没有发送邮件或更改权限。'
}
