import type { Goal, GoalService, WorkEntry, WorkService } from '../work/model'
import { createSource } from '../data/source'

const initialWork: WorkEntry[] = [
  {
    id:'small-screen', kind:'task', title:'Check primary button visibility on small screens',
    author:'Zoe Chen', threadId:'review', messageId:'responsive', due:'Today, 4:00 PM',
    request:'After Zoe updates the layout, open the welcome page on a small phone and confirm that “Create task” is visible without scrolling.',
  },
  {
    id:'interviews', kind:'task', title:'Prepare the interview guide for Friday’s retest',
    due:'Tomorrow, 10:00 AM',
    request:'List the key steps for creating a task for the first time. Leave space to record the time for each step and the participant’s exact words.',
  },
  {
    id:'share-notes', kind:'approval', simulated:true, title:'Share “Onboarding review.md” with the project team',
    author:'Quinn Lin', threadId:'review', messageId:'walkthrough', due:'Today, 5:00 PM',
    request:'The project team should be able to read the notes from the last review before Friday’s retest.',
    scope:'Team members who have not joined the Room can also view the document. Everyone has read-only access, and people outside the team cannot access it.',
  },
  {
    id:'queue-time', kind:'decision', title:'Should the retest report list queue time separately?',
    author:'Evan Xu', threadId:'evaluation', messageId:'latency', due:'Tomorrow, 12:00 PM',
    request:'Both model groups will be retested with the same sample set. The report will include time to first token and total response time, so we need to agree on how to measure queue time.',
    choices:[
      {id:'separate',label:'List queue time separately', effect:'Track queue duration on its own to compare model speed. We will need to capture when each request starts running.'},
      {id:'total',label:'Include it in total response time', effect:'Keep the current measure to show total user wait time. Queueing during busy periods may skew model comparisons.'},
    ],
  },
]

const goals:Goal[] = [
  {id:'interviews', category:'Follow-up', title:'Complete the first round of collaboration interviews', note:'Due Friday · 3 of 5 teammates interviewed; 2 still to schedule'},
  {id:'guide', parent:'interviews', category:'Follow-up', title:'Prepare the interview guide and finish the first three interviews', done:true},
  {id:'meetings', parent:'interviews', category:'Follow-up', title:'Schedule interviews with two more teammates'},
  {id:'review', parent:'interviews', category:'Follow-up', title:'Summarize recurring issues and send them to the product team'},
  {id:'samples', category:'Goal', title:'Choose evaluation samples for long document summaries', note:'Due Monday · Review with Samuel'},
  {id:'collect', parent:'samples', category:'Goal', title:'Choose two samples each from weekly reports, meeting notes, and retrospectives'},
  {id:'check', parent:'samples', category:'Goal', title:'Verify the numbers and dates in each sample'},
  {id:'weekly', category:'Goal', title:'Summarize this week’s product team progress', note:'Weekly report draft is ready', done:true},
]

export function demoWork():WorkService {
  const state = createSource(initialWork)
  return {
    ...state,
    async add(input) {
      const entries = state.getSnapshot()
      if (entries.some(e=>e.threadId===input.threadId && e.messageId===input.messageId)) return
      state.set([{...input,id:crypto.randomUUID(),kind:'task'},...entries])
    },
    async resolve(id,result,note) {
      state.set(state.getSnapshot().map(e=>e.id===id?{...e,result,note}:e))
    },
  }
}

export function demoGoals():GoalService {
  const state = createSource(goals)
  return {
    ...state,
    async create(input) {
      const item = {...input,id:crypto.randomUUID()}
      const list = state.getSnapshot()
      state.set(item.parent?[...list,item]:[item,...list])
    },
    async update(id,patch) {
      state.set(state.getSnapshot().map(item=>item.id===id?{...item,...patch}:item))
    },
    async remove(id) {
      state.set(state.getSnapshot().filter(item=>item.id!==id && item.parent!==id))
    },
  }
}
