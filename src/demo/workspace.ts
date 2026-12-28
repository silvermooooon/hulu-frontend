import { createSource } from '../data/source'
import type { Idea, Post, Preferences, SettingsService, WorkspaceService } from '../workspace/model'

const posts:Post[] = [
  {id:crypto.randomUUID(),author:'Quinn Lin',area:'Product review',date:'Yesterday · 4:20 PM',color:'#e4eae4',
    text:'This week’s usability interviews are ready. Three teammates asked to jump from a message straight to the quoted passage in a file.',
    detail:'Next week’s prototype will preserve the reading position. Selecting a quote will open the file on the right and highlight the original passage in context.',
    thread:'review',message:'walkthrough'},
  {id:crypto.randomUUID(),author:'Evan Xu',area:'Model evaluation',date:'Yesterday · 10:16 AM',color:'#ede4d9',
    text:'I added long-document summaries to the model comparison table. On Monday, let’s check whether any numbers or dates are missing.',
    detail:'Both model groups will use the same set of long documents. Please review the timing proposal and decide whether queue time should be listed separately.',
    thread:'evaluation',message:'latency'},
  {id:crypto.randomUUID(),author:'Zoe Chen',area:'Design collaboration',date:'Dec 25',color:'#e4e8f2',
    text:'File previews in messages are updated. Long titles now keep the file type visible, and image and document actions share the same top-right menu.',
    detail:'I also added a narrow-window example. When you open a chat beside a document on a laptop, take a look at the toolbar spacing.',
    thread:'review',message:'responsive'},
]

const initialIdeas:Idea[] = [
  {id:crypto.randomUUID(),title:'Give every meeting a one-page brief',note:'Bring the last decision, open questions, and latest materials together.',marked:true},
  {id:crypto.randomUUID(),title:'Draft in a side chat, then bring it back',note:'Start a side chat from part of a discussion and return only the final version to the main chat.',marked:false},
  {id:crypto.randomUUID(),title:'Resume reading where you left off',note:'Return to the last heading when you reopen a long document.',marked:false},
]

export function demoWorkspace():WorkspaceService {
  const state = createSource({
    posts,ideas:initialIdeas,featured:{threadId:'main',messageId:'sample',date:'Today · 9:40 AM',text:'Use this table on Friday to compare first clicks, completion time, and participant quotes across the two onboarding versions.'},
  })
  return {
    ...state,
    async saveIdea(idea,id) {
      const data = state.getSnapshot()
      const ideas = id ? data.ideas.map(item=>item.id===id ? {...idea,id} : item)
        : [{...idea,id:crypto.randomUUID()},...data.ideas]
      state.set({...data,ideas})
    },
  }
}

export function demoSettings():SettingsService {
  const state = createSource<Preferences>({
    awake:'Off',browser:'Built-in browser',web:'Ask when needed',taskRules:{},
    blocked:['Finance portal'],connectors:['Project workspace'],folders:{'Project files':'View only','Meeting notes':'Can edit','Design resources':'No access'},
    status:'idle',color:'Default',enterToSend:true,
  })
  return {
    ...state,
    apps:['Finance portal','Contacts','Team calendar'],
    connectors:['Project workspace','Team calendar','Work email'],
    async change(patch) { state.set({...state.getSnapshot(),...patch}) },
  }
}
