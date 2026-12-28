import type { AgentData, AgentService, Activity, ApprovalRow, ByDate } from '../agent/model'
import { createSource } from '../data/source'
import { browserDemo } from './browser'

const history: [string, Activity[]][] = [
  ['Yesterday', [{
    title:'Confirm access to the comparison page', detail:'Check Samuel’s access to the model comparison page', time:'9:48 AM',
    steps:[['Review sharing scope','Samuel can view the model comparison page.'],['Check approval result','This view was approved. Edit access was not granted.']],
    summary:'The sharing scope is confirmed. View access details in Approvals.',
  }]],
]

const today: Activity[] = [
  {
    title:'Practice browser takeover for onboarding review', detail:'The sample page is open and ready for you to take over', time:'10:25 AM',
    origin:[browserDemo.id,browserDemo.messages.find(m=>m.browser)!.id],
    steps:[
      ['Confirm scope','Open the local example.com sample in the built-in browser and leave it on the home page.'],
      ['Prepare the handoff','Have the subagent open the sample page and confirm it can be previewed from chat.'],
    ],
    childSteps:[
      ['Open sample page','Loaded the local example.com sample in a separate tab.'],
      ['Check the page','The page title is **Example Domain**.\n\nThe browser is on the home page. No links were clicked.'],
      ['Return a chat preview','Added a webpage thumbnail and preview link to the original conversation.'],
    ],
    summary:'The sample page is ready. Open the preview from the original message, then select “Control browser” to control it. When you are done, return control to Hulu.',
  },
  {
    title:'Organize onboarding review notes', detail:'Summarize friction from creating a first task', time:'10:13 AM',
    steps:[['Review session notes','Three of five participants looked for “Skip” on the welcome screen.'],['Flag items to retest','Retest the small-screen layout and onboarding entry point on Friday.']],
    summary:'On Friday, check whether participants can find “Skip” and whether “New” is visible on a small screen.',
    origin:['review','walkthrough'],
  },
  {
    title:'Assign Friday retest follow-ups', detail:'Quinn Lin will review onboarding; Zoe Chen will check the small-screen layout', time:'9:42 AM', origin:['main','like'],
    steps:[['Review assignments','Design and frontend will each check one piece of feedback.'],['Confirm sharing scope','You wanted to stay in the main chat, so I replied to the message with 👍.']],
    summary:'The notes stay in your Personal workspace and have not been sent to Product review.',
  },
  {
    title:'Review two onboarding comments', detail:'Compare participant quotes in “Review excerpts.rtf”', time:'9:41 AM', origin:['main','rich-text'],
    steps:[['Participant 03','“Do I have to read the whole intro?” Check whether they can find “Skip” on Friday.'],['Participant 05','“I scrolled down a little before I saw New.” Check the button position on small screens.']],
    summary:'Track onboarding skip and finding the New button separately to see which change helps during retesting.',
  },
  {
    title:'Prepare Friday’s onboarding retest sheet', detail:'Compare first-task creation in both versions side by side', time:'9:40 AM', origin:['main','sample'],
    steps:[['Set the test task','Ask participants to create a task for an article they plan to read tomorrow. Do not point out where to start.'],['Choose what to record','For each version, record the first click, time to finish, and participant quotes.']],
    summary:'“Onboarding review notes.md” is in the main chat. You can start with the old version.',
  },
  {
    title:'Clarify model evaluation timing', detail:'Compare listing queue time separately with including it in total time', time:'9:36 AM',
    steps:[['Collect the options','The review discussion surfaced two ways to measure time.'],['Summarize the choices','List queue time separately or include it in total time.']],
    summary:'The two timing approaches are ready for the project team to discuss.',
    origin:['evaluation','latency'],
  },
]

const approvals: ByDate<ApprovalRow> = [
  ['Yesterday', [
    ['Share comparison page with Samuel', 'Approved', '9:48 AM', 'Samuel can view the model comparison page. This approval applies once.'],
    ['Share meeting summary with project workspace', 'Rejected', '8:39 AM', 'The meeting summary stays as a personal draft and was not published to the project workspace.'],
  ]],
  ['Dec 25', [
    ['View project status report', 'Approved', '9:17 AM', 'View-only access to this week’s status report in the Product development workspace.'],
  ]],
]

export function demoAgent():AgentService {
  const state = createSource<AgentData>({
    profile:{
      name:'Hulu',status:'idle',
      persona:'I’m your work assistant. I help organize information, follow up on tasks, and prepare documents. Start with the conclusion, then list the key evidence.',
      memory:'Write weekly updates with progress, risks, and next steps.',
    },
    activities:[['Today',today],...history],approvals,
    schedules:[{id:'monitor',simulated:true,title:'Check for updates to the onboarding retest sheet',interval:'weekdays at 9:30 AM',status:'paused',runs:[]}],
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
