import { createSource } from '../data/source'
import type { WorkEntry, WorkService } from '../work/model'
import type { TrackedTask, WorkCommand, WorkTracking } from '../work/trackingModel'

type TrackedWork = WorkEntry & {tracking:WorkTracking}

export function exampleWork(base:WorkService,mainId:string,signal:AbortSignal):WorkService {
  let entries = initialWork(mainId)
  const list = ()=>[...entries,...base.getSnapshot().filter(entry=>!entry.threadId || entry.threadId===mainId)]
  const state = createSource(list())
  const unsubscribe = base.subscribe(()=>state.set(list()))
  const timers = new Set<number>()
  signal.addEventListener('abort',()=>{
    unsubscribe()
    timers.forEach(timer=>clearTimeout(timer))
  },{once:true})

  function publish(entry:TrackedWork) {
    entries = [entry,...entries.filter(work=>work.id!==entry.id)]
    state.set(list())
  }

  return {
    ...base,...state,
    async control(command) {
      const entry = entries.find(item=>item.id===command.workId)!
      const {tracking} = entry
      if (command.version!==tracking.version) {
        publish({...entry,tracking:{...tracking,receipt:{state:'conflict',text:'Review the latest task and try again.'}}})
        return
      }
      const task = tracking.tasks.find(item=>item.id===command.taskId)!
      publish({...entry,tracking:{...tracking,receipt:{state:'accepted',text:'Waiting for Hulu to update the task.'}}})
      // Accept the command now. A later snapshot shows the result of the background work.
      const timer = setTimeout(()=>{
        timers.delete(timer)
        const {update,text} = apply(task,command)
        const tasks = tracking.tasks.map(t=>t.id===task.id ? {...t,...update} : t)
        const remaining = tasks.filter(t=>t.actions?.length).length
        const summary = remaining===0 ? 'Finished' : remaining===1 ? '1 open task' : remaining+' open tasks'
        const time = new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
        const activity = [{id:crypto.randomUUID(),text,time},...(tracking.activity ?? [])]
        publish({...entry,result:remaining ? undefined : {kind:'complete'},tracking:{
          ...tracking,version:Number(tracking.version)+1,tasks,summary,activity,receipt:{state:'applied',text},
        }})
      },1200)
      timers.add(timer)
    },
  }
}

function apply(task:TrackedTask,command:WorkCommand):{update:Partial<TrackedTask>;text:string} {
  const complete = {status:'Completed',progress:100,actions:[]}
  switch (command.action) {
    case 'pause': return {update:{status:'Paused',actions:['resume','update','cancel']},text:'Paused “'+task.title+'”.'}
    case 'resume': return {update:{status:'In progress',progress:80,actions:['pause','update','cancel']},text:'Resumed “'+task.title+'”.'}
    case 'cancel': return {update:{status:'Canceled',progress:undefined,actions:[]},text:'Canceled “'+task.title+'”.'}
    case 'update': return {update:{detail:command.text},text:'Updated instructions for “'+task.title+'”.'}
    case 'answer': return {update:{...complete,detail:command.text},text:'Saved your answer for “'+task.title+'”.'}
    case 'confirm': return {update:complete,text:'Confirmed “'+task.title+'”.'}
    case 'recheck': return {
      update:{detail:'Participant 03 paused at the introduction. We cannot tell whether they saw Skip.',actions:['confirm','update']},
      text:'Checked the original quote and revised the conclusion.',
    }
  }
}

function initialWork(threadId:string):TrackedWork[] {
  return [
    {
      id:'review',kind:'task',title:'Friday onboarding review',threadId,messageId:'ask',
      tracking:{
        version:1,summary:'3 open tasks',
        tasks:[
          {id:'paths',title:'Compare first clicks',status:'In progress',progress:60,actions:['pause','update','cancel'],
            detail:'Compare the two versions using the session notes.'},
          {id:'phone',title:'Check the small screen',status:'Needs an answer',actions:['answer'],
            detail:'Which phone width should I use for the retest?'},
          {id:'skip',title:'Review the Skip finding',status:'Needs review',actions:['confirm','recheck'],
            detail:'Participant 03 may have missed Skip. Does the quote support that conclusion?'},
        ],
        files:[{name:'Retest plan.md',text:'# Friday retest\n\nCompare the first click, time to create a task and visibility of Skip.'}],
        activity:[{id:'notes',time:'9:41 AM',text:'Added the two interview excerpts.'},
          {id:'plan',time:'9:40 AM',text:'Created the retest plan.'}],
      },
    },
    {
      id:'quotes',kind:'task',title:'Interview excerpts',threadId,messageId:'read',result:{kind:'complete'},
      tracking:{
        version:2,summary:'Completed',
        tasks:[{id:'notes',title:'Separate the two findings',status:'Completed',progress:100,
          detail:'Keep the first-click observation separate from the small-screen layout issue.'}],
        activity:[{id:'separate',time:'9:41 AM',text:'Reviewed both participant comments.'}],
      },
    },
  ]
}
