import type { Draft, Message, Thread } from '../chat/model'
import { browserDemo, browserMessage } from './browser'
import { requestDemos, requestFor } from './requests'

const sampleMd = {
  name: 'Onboarding review notes.md',
  text: `# Friday onboarding review

Ask each participant to create a task for tomorrow to read the model release notes, then attach the source link.

- Record the location of the **first click** and what they say when they pause.
- On a **small phone**, check whether they need to scroll to see **New**.
- Use the same task in both versions. Clear the previous onboarding notes before each run.

## Session notes

| Version | First click | Time | Participant quote |
| --- | --- | --- | --- |
| Old |  |  |  |
| New |  |  |  |

Start timing when the welcome screen appears and stop when the \`task_created\` event fires.

\`\`\`ts
const seconds = (createdAt - openedAt) / 1000
\`\`\`

> If someone pauses, ask "What are you looking for?" Don't point out where **Skip** is.`
}

const sampleRtf = {
  name: 'Review excerpts.rtf',
  text: String.raw`{\rtf1\ansi\ansicpg1252\cocoartf2761
{\fonttbl\f0\fswiss\fcharset0 Helvetica;}
{\colortbl;\red255\green255\blue255;}
\paperw11900\paperh16840\margl1440\margr1440
\pard\tx720\tx1440\tx2160\pardirnatural\partightenfactor0
\f0\fs24 \cf0 03  \u8220?Do I have to read the whole intro?\u8221?\par
05  \u8220?I scrolled down a little before I saw New.\u8221? }`
}

export const initialThreads: Thread[] = [
  {
    id: 'main', title: 'Main chat',
    messages: [
      {id:'brief', day:'Yesterday', role:'user', time:'7:03 PM', divider:'Yesterday, 7:03 PM', text:'How should I open Friday\'s onboarding review without reminding everyone to click **Skip**?'},
      {id:'agenda', day:'Yesterday', role:'agent', time:'7:04 PM', text:
        '## Start with this prompt\n\n> You want to read this model release note tomorrow. Create a task for yourself and attach the link.\n\nThen let them try it on their own and note the **first click**.\n\n1. How long did they pause on the welcome screen?\n2. Did they scroll to find **New**?\n3. After creating the task, could they find it again?\n\nUse `task_created` as the endpoint for both versions.\n\n```ts\nconsole.log("task_created", Date.now())\n```\n\nSource link for participants: [Ling 3.3 Flash release notes](https://www.businesswire.com/news/home/20261225944009/en/Ant-Group-Open-Sources-Ling-3.3-flash-with-Major-Agentic-Gains-and-Up-to-2.75x-Throughput-at-the-Same-Model-Scale)'},
      {id:'ask', role:'user', time:'9:40 AM', divider:'9:40 AM', text:'Make a session sheet for Friday so we can compare both versions side by side.'},
      {id:'reply', role:'agent', time:'9:40 AM', text:'I left one row for each version and a column for participant quotes.'},
      {id:'sample', role:'agent', time:'9:40 AM', file:{...sampleMd,createdAt:5}},
      {id:'rich-text', role:'user', time:'9:41 AM', file:{...sampleRtf,createdAt:6}},
      {id:'read', role:'user', time:'9:41 AM', text:'Can we combine these two comments from the last round?'},
      {id:'result', role:'agent', time:'9:41 AM', reaction:'👍', text:'I\'d keep them separate.\n\nParticipant 03 asked, "Do I have to read the whole intro?" They may not have noticed **Skip**.\n\nParticipant 05 said, "I scrolled down a little before I saw New." That points to the **small-screen layout**.'},
      {id:'like', role:'user', time:'9:42 AM', reaction:'👍', text:'I\'ll ask Quinn Lin to review the entry point and work with Zoe Chen on the small-screen check. Keep it in this chat for now.'},
      {id:'liked', role:'agent', time:'9:42 AM', text:'Sounds good. The session sheet can stay here until you\'re ready to bring it to **Product review**.'},
    ],
  },
  {
    id:'design', title:'Cover concept',
    messages:[
      {id:'prompt', day:'Yesterday', role:'user', time:'4:30 PM', divider:'Yesterday, 4:30 PM', text:'I need a cover for an internal share-out. Give me a concise text-to-image prompt.'},
      {id:'concept', day:'Yesterday', role:'agent', time:'4:30 PM', text:'## Share-out cover\n\n> Two translucent panes of glass overlap in late-afternoon sunlight, catching a soft beam of blue. Light gray background with open space on the left.\n\n- **Aspect ratio:** 16:9, for a presentation screen\n- **Composition:** place the subject in the lower-right corner\n- **Text:** don\'t add a title during generation; add it in layout afterward\n\nFor a portrait poster, change the ratio to `3:4`.'},
    ],
  },
  browserDemo,
  ...requestDemos,
]

export const requestsLike = /\blike (?:this|that|my|the last) (?:message|reply|post)\b|\bgive (?:this|that|it|me|this message|my message) a (?:like|thumbs[ -]?up)\b|\breact with (?:a thumbs[ -]?up|👍)/i

export function response(draft: Draft, time: string): Message[] {
  const reply = (text: string): Message => ({id:crypto.randomUUID(), role:'agent', time, text})
  if (draft.files.length) {
    if (draft.files[0].name==='Interview guide.md' && draft.text.startsWith('Summarize the key points and next steps')) {
      return [reply(`## Friday retest plan

Schedule the remaining **two teammates** for 20 minutes each.

1. **3-minute intro:** ask them to recall how they found a file last time.
2. **12-minute task:** watch them find, verify, and reply to the file.
3. **5-minute recap:** ask which step took the longest.

Put first click, lookup time, and backtracks for both prototypes in one table.`)]
    }
    const names = draft.files.map(file => '"'+file.name+'"').join(', ')
    return [reply(`Got ${names}. Open a file card to preview it beside the chat.`)]
  }
  if (/^let['’]s discuss ["“]/i.test(draft.text)) {
    const steps = draft.text.split('\n').filter(line=>line.startsWith('• ')).map(line=>line.slice(2))
    if (steps.includes('Schedule interviews with two more teammates')) return [reply(`Schedule the remaining **two teammates** today and offer each person two time slots. Set aside 20 minutes per session.

During Friday's retest, record three things:

- How long it took to find the source
- Where they clicked first
- Whether their reading position was preserved when they returned to chat

Compare these results with the first three sessions, then bring recurring issues to **Product review**.`)]
    if (steps.length) return [reply(`Start with "${steps[0]}". Confirm an owner and due date, then add the result under this goal.`)]
    return [reply('First, decide what success would look like. Then choose one task you can finish today and add it as a subgoal.')]
  }
  if (draft.text.startsWith('Please change the scheduled task ')) return [reply('You can pause or resume this task under Tasks and activity. This demo keeps the original schedule.')]
  const card = requestFor(draft.text,time)
  if (card) return [card]
  const rooms = /\b(?:meeting rooms?|conference rooms?|qimu)\b/i.test(draft.text)
  if (rooms || /\b(?:browser|take ?over|open (?:a |the )?web ?page|example\.com)\b/i.test(draft.text)) {
    return [reply(rooms ? 'I\'ll check which meeting rooms are available tomorrow. Take over the page to choose a time and room.' :
      'I\'ll use a local demo page to show browser handoff. You can take control whenever the preview opens.'),
      browserMessage(time,rooms?'rooms':'example','working')]
  }
  if (requestsLike.test(draft.text)) return [reply('I liked that message.')]
  if (/\b(?:send|create|generate|make)\b.*\b(?:file|document)\b|\btest file\b/i.test(draft.text)) {
    return [reply('Here\'s the Friday onboarding review sheet, with both versions in one table.'),
      {id:crypto.randomUUID(), role:'agent', time, file:{...sampleMd,createdAt:Date.now()}}]
  }
  if (/\b(?:markdown|code|formatting)\b/i.test(draft.text)) {
    return [reply('## Markdown example\n\nThis text includes **bold** and `inline code`.\n\n- Confirm the meeting agenda\n- Organize the task list\n\n```python\nprint("hello, Hulu")\n```\n\n> Put important takeaways in a quote block.')]
  }
  if (draft.quote) return [reply('Got it. I\'ll continue from the message you quoted.')]
  if (/\bhello\b|^hi\b/i.test(draft.text)) return [reply('Hi! What would you like to work on today?')]
  return [reply('Got it. Would you like me to turn this discussion into a Markdown file?')]
}
