import { messageFiles, type Draft, type Message, type Thread } from '../chat/model'
import type { Directory, Speaker } from '../rooms/model'

const people = {
  me:   {name:'You',      tone:'blue',   job:'Member'},
  lin:  {name:'Quinn Lin',tone:'mint',   job:'Product designer'},
  chen: {name:'Zoe Chen', tone:'peach',  job:'Frontend developer'},
  xu:   {name:'Evan Xu',  tone:'violet', job:'ML engineer'},
  yu:   {name:'Kelly Yu', tone:'gold',   job:'User researcher'},
  ye:   {name:'Finn Ye',  tone:'rose',   job:'Product operations'},
}

export const directory:Directory = {
  selfId:'me',
  people:Object.entries(people).map(([id,person])=>({...person,id,agentId:'bot-'+id,agentName:'Hulu'})),
}

const notes = {
  name: 'Onboarding review.md',
  text: `# Onboarding review

This round focuses on the guidance people see when they create their first task.

## What we observed

- Three of five participants looked for a way to skip the welcome screen.
- On a small screen, the primary button was below the fold.
- After creating a task, every participant could find it again.

## Friday retest

Compare first-task completion time before and after the change. Note where people get stuck and capture their words.`
}

export const initialRooms: Thread[] = [
  {
    id:'review', title:'Product review',
    room:{
      owner:'me', goal:'Help new users create their first task sooner.',
      members:[{id:'me',agent:true},{id:'lin',agent:true},{id:'chen',agent:true}],
      pending:[], unread:true,
    },
    messages:[
      {id:'observation', role:'member', senderId:'lin', time:'10:12 AM', divider:'Today, 10:12 AM', text:'We reviewed the first screen yesterday. Three of the five users looked for **Skip**.'},
      {id:'walkthrough', role:'member', senderId:'lin', time:'10:12 AM', file:{...notes,createdAt:7}},
      {id:'responsive', role:'member', senderId:'chen', time:'10:14 AM', text:'The primary button also fell below the fold on small screens. I\'ll adjust that.', reaction:'👍'},
      {id:'plan', role:'user', senderId:'me', time:'10:16 AM', text:'@Quinn Lin\'s Hulu, what should we focus on in Friday\'s retest?'},
      {id:'suggestion', role:'agent', senderId:'bot-lin', time:'10:16 AM', text:'First, see whether people can find **Skip** on their own. Then compare how long each version takes to create a first task.'},
      {id:'followup', role:'member', senderId:'lin', time:'10:18 AM', text:'Sounds good. I\'ll move the link to the upper-right corner and share the update this afternoon.'},
    ],
  },
  {
    id:'evaluation', title:'Model evaluation',
    room:{
      owner:'xu', goal:'Use the same test set and timing rules for this week\'s model comparison.',
      members:[{id:'xu',agent:true},{id:'me',agent:false},{id:'chen',agent:false}],
      pending:[],
    },
    messages:[
      {id:'sample-set', role:'user', senderId:'me', time:'9:32 AM', divider:'Today, 9:32 AM', text:'The long-document samples are ready. Let\'s run both groups on the same set for an easier comparison.'},
      {id:'latency', role:'member', senderId:'xu', time:'9:35 AM', text:'Should we report queue time separately from response time?'},
      {id:'benchmark', role:'member', senderId:'chen', time:'9:37 AM', text:'I can add two columns: time to first token and time to complete response.'},
    ],
  },
]

export function roomReply(thread: Thread, draft: Draft, request: Message, agent: Speaker, time:string): Message {
  const quote = {id: request.id, author:'You', excerpt: request.text!}
  const file = draft.files.at(-1) ?? thread.messages.flatMap(messageFiles).at(-1)
  let text: string
  if (draft.files.length) {
    text = `This message includes "${file!.name}". Mark the sections everyone needs to confirm, then discuss them one at a time.`
  } else if (thread.id==='review') {
    text = agent.owner==='lin' ? 'Move **Skip** to the upper-right corner of the first screen. In the next round, check whether people can create a task without help.'
      : agent.owner==='chen' ? 'Add two acceptance cases: show the guide on the first visit, then open the workspace directly on a later visit after someone skips it.'
      : 'First, test the welcome guidance. Quinn Lin can adjust the entry point, Zoe Chen can check the small-screen layout, and we can compare feedback on Friday.'
  } else if (thread.id==='evaluation') {
    text = 'Retest with the same samples and report time to first token separately from full response time, so queue time does not get mixed in.'
  } else if (agent.owner==='lin') {
    text = 'From a user experience perspective, pick a common scenario and record the outcome and any friction at each step.'
  } else if (agent.owner==='chen') {
    text = 'For delivery, break the discussion into small, testable tasks. Give each one an owner and list its dependencies.'
  } else if (file) {
    text = `This Room recently shared "${file.name}". List the open questions about it, then assign an owner to each.`
  } else {
    text = thread.room!.goal ? `For "${thread.room!.goal}", agree on acceptance criteria for this round, then confirm the owner and timing.`
      : 'This Room does not have a goal yet. First decide what this discussion needs to settle, then turn the follow-up into tasks.'
  }
  return {id:crypto.randomUUID(), role:'agent', senderId:agent.id, time, text, quote}
}
