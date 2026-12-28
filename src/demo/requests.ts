import type { Message, Thread } from '../chat/model'
import { answerLabel, type Answer, type ChatRequest } from '../requests/model'

const mail = {
  recipient:'Quinn Lin', to:'demo@example.invalid', subject:'Friday retest report',
  body:'Compare the time it takes to create a task in each version on Friday. Also note whether the main button is visible on a small screen.',
}
const action = 'Send the weekly report to '+mail.recipient
const preview = [
  {label:'To',value:mail.recipient+' ('+mail.to+')',preview:true},
  {label:'Subject',value:mail.subject,preview:true},
  {label:'Body',value:mail.body,preview:true},
]

const formats = [
  {
    id:'brief',label:'Brief summary',effect:'Summarize the last review and Friday’s retest plan in one paragraph.',
    body:'In the last review, 3 of 5 participants looked for “Skip” on the welcome page. On small screens, they also had to scroll to see “Create task.” On Friday, we’ll compare task creation time across two versions. We’ll watch whether people find “Skip” in the upper right and whether the button is visible without scrolling on a small screen.',
  },
  {
    id:'report',label:'Detailed report',effect:'List participant quotes, the related changes, and how each change will be verified.',
    body:`**Onboarding review and Friday retest**

1. **Onboarding entry point** 3 of 5 participants looked for “Skip.” Participant 03 asked, “Do I have to read the whole intro?” Quinn Lin plans to move the control to the upper right. During the retest, don’t point out its location; record the first click.
2. **Small-screen layout** Participant 05 said, “I scrolled down a little before I saw New.” Zoe Chen is updating the layout. First check whether the button is visible above the fold, then record whether scrolling was needed.

Ask participants to create a task to read tomorrow’s model release notes and attach the source link in both versions. Start timing when the welcome page appears and stop when \`task_created\` fires.`,
  },
  {
    id:'visual',label:'Visual comparison',effect:'Show the two points of friction in a flow and comparison table, with a retest plan.',
    body:`**Welcome page → Skip onboarding → Create task**

| Entry point | Last review | Friday retest |
| --- | --- | --- |
| Skip | 3 of 5 participants searched for it | See whether they find it in the upper right on their own |
| Create task | Participant 05 had to scroll to see the button | Check whether it appears above the fold on a small screen |

Record the first click, time to create the task, and a direct quote during each pause for both versions.`,
  },
]

function prompt(kind:ChatRequest['kind'], time:string):Message {
  const id = crypto.randomUUID()
  const card:ChatRequest = kind==='decision' ? {
    id,kind,
    title:'Which report format should we use?',
    request:'Choose a format for sharing the onboarding review results and Friday retest plan with the project team.',
    choices:formats.map(({id,label,effect})=>({id,label,effect})),
  } : {
    id,kind,
    title:'Demo approval · '+action,
    request:preview.map(field=>field.label+'  '+field.value).join('\n'),
    approval:{
      provider:'Gmail',icon:'gmail',simulated:true,action,
      description:'Demo only. No email will be sent.',
      receipts:{allow:'Approved. No email was sent.',deny:'Rejected. No email was sent.'},
      detailsLabel:'Technical details',
      details:[
        ...preview,
        {label:'Host',value:'gmail'},
        {label:'Method',value:'users.messages.send'},
        {label:'Route',value:'/users.messages.send?target='+mail.to},
        {label:'Policy',value:'connector.gmail.users.messages.send'},
      ],
    },
  }
  return {id:crypto.randomUUID(),role:'agent',day:'Today',time,card,
    text:card.kind==='decision' ? card.title : 'The weekly report is drafted. Check the recipient and body.'}
}

export const requestDemos:Thread[] = [
  {
    id:'ask-format',title:'Weekly report format',
    messages:[
      {id:'week',role:'user',divider:'Today, 10:28 AM',time:'10:28 AM',text:'This report covers the onboarding review and Friday retest. Let me choose a format first.'},
      prompt('decision','10:28 AM'),
    ],
  },
  {
    id:'mail-approval',title:'Weekly report approval',
    messages:[
      {id:'send-report',role:'user',divider:'Today, 10:31 AM',time:'10:31 AM',text:'Please route the Friday retest report to '+mail.recipient+' for approval, but don’t send it.'},
      prompt('approval','10:31 AM'),
    ],
  },
]

export function requestFor(text:string,time:string) {
  if (/\b(approval|approve|authorize|permission card|send (?:an? |the )?email|email the (?:weekly )?report)\b/i.test(text)) return prompt('approval',time)
  if (/\b(ask me|let me choose|choose a format|which format|format options?|(?:decision|question|choice) card|multiple choice|weekly report format)\b/i.test(text)) return prompt('decision',time)
}

export function receipt(card:ChatRequest, result:Answer) {
  if (card.kind==='decision' && result.kind==='choice') {
    return formats.find(option=>option.id===result.choiceId)?.body ?? 'Your choice has been saved.'
  }
  if (card.kind==='approval' && result.kind!=='choice' && card.approval.receipts) {
    return card.approval.receipts[result.kind]
  }
  return answerLabel(result,card.choices)+'.'
}
