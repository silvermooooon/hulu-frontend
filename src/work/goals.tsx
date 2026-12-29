import { useState } from 'react'
import type { StartDiscussion } from '../chat/model'
import { useSession, useSnapshot } from '../data/session'
import { useFeatures } from '../features'
import type { Category, Goal } from './model'
import { Dialog, Icon, Popover } from '../ui'
import './goals.css'

const categories = ['Follow-up', 'Goal'] as const

export type GoalView = {
  selected?: string
  completed: boolean
  first: Category
  subtitles: boolean
  autoSort: boolean
}

export const initialGoalView:GoalView = {
  completed:false,first:'Follow-up',subtitles:true,autoSort:false,
}

type Menu = {anchor:HTMLElement; kind:'options'|'category'} | {anchor:HTMLElement; kind:'goal'; goal:Goal}
type Edit = {action:'Rename'|'Add subgoal'|'Delete'; goal:Goal}

export function Goals({onDiscuss,view,setView}:{
  onDiscuss:StartDiscussion
  view:GoalView
  setView:(next:GoalView)=>void
}) {
  const {goals:service,run} = useSession()
  const {sideChats} = useFeatures()
  const goals = useSnapshot(service)
  const [category,setCategory] = useState<Category>('Goal')
  const [title,setTitle] = useState('')
  const [menu,setMenu] = useState<Menu>()
  const [edit,setEdit] = useState<Edit>()
  const {selected,completed,first,subtitles,autoSort} = view
  const current = goals.find(goal=>goal.id===selected)
  const order = first==='Follow-up' ? categories : [...categories].reverse()
  const visible = goals.filter(goal=>goal.parent===selected && (current || !!goal.done===completed))
  if (autoSort) visible.sort((a,b)=>Number(!!a.done)-Number(!!b.done) || a.title.localeCompare(b.title,'en-US'))
  const finished = goals.filter(goal=>!goal.parent && goal.done).length

  function change(patch:Partial<GoalView>) {
    setView({...view,...patch})
  }
  function discuss(goal:Goal) {
    const steps = goals.filter(g=>g.parent===goal.id && !g.done).map(g=>'• '+g.title)
    const context = [goal.note,...steps].filter(Boolean).join('\n')
    onDiscuss(goal.title, ['Let’s discuss “'+goal.title+'.”',context,'Help me work out the next steps.'].filter(Boolean).join('\n\n'))
  }
  function save({action,goal}:Edit, name:string) {
    const request = action==='Delete' ? service.remove(goal.id)
      : action==='Add subgoal' ? service.create({title:name,category:goal.category,parent:goal.id})
      : service.update(goal.id,{title:name})
    run(request,()=>{
      if (action==='Delete' && goal.id===selected) change({selected:undefined})
      if (action==='Add subgoal') change({selected:goal.id})
      setEdit(undefined)
    })
  }

  function more(goal:Goal) {
    return <button className="round goal-more" aria-label={'More options for '+goal.title}
      aria-expanded={menu?.kind==='goal' && menu.goal.id===goal.id}
      onClick={e=>setMenu(menu?.anchor===e.currentTarget ? undefined : {kind:'goal',goal,anchor:e.currentTarget})}>
      <Icon name="more" size={18}/>
    </button>
  }

  function row(goal:Goal) {
    return <div key={goal.id} className="goal-row" data-done={!!goal.done}>
      <button className="goal-mark" role="checkbox" aria-checked={!!goal.done}
        aria-label={(goal.done?'Mark as active':'Mark complete')+' · '+goal.title}
        onClick={()=>run(service.update(goal.id,{done:!goal.done}))}>
        <span>{goal.done && <Icon name="check" size={14}/>}</span>
      </button>
      <button className="goal-title" onClick={()=>goal.parent ? run(service.update(goal.id,{done:!goal.done})) : change({selected:goal.id})}>
        <strong>{goal.title}</strong>
        {subtitles && goal.note && <small>{goal.note}</small>}
      </button>
      {more(goal)}
    </div>
  }

  return <section className="goals-view" aria-label="Goals">
    {current || completed ? <div className="goals-toolbar">
      <button className="goals-back" onClick={()=>change(current ? {selected:undefined} : {completed:false})}>
        <Icon name="back" size={16}/>{current && completed?'Completed goals':'Back to goals'}
      </button>
      {current && more(current)}
    </div> : <button className="round goals-options" aria-label="Goal display options" aria-expanded={menu?.kind==='options'}
      onClick={e=>setMenu(menu?.kind==='options'?undefined:{kind:'options',anchor:e.currentTarget})}>
      <Icon name="more" size={19}/>
    </button>}

    {current ? <div className="goal-detail">
      <h2>{current.title}</h2>
      {current.note && <p>{current.note}</p>}
      <div className="goal-actions">
        {sideChats && <button onClick={()=>discuss(current)}><Icon name="chat" size={16}/>Discuss</button>}
        <button onClick={()=>run(service.update(current.id,{done:!current.done}))}>
          <Icon name={current.done?'back':'check'} size={16}/>{current.done?'Mark as active':'Mark complete'}
        </button>
      </div>
      {visible.length>0 && <h3>Subgoals<span>{visible.filter(goal=>goal.done).length} / {visible.length}</span></h3>}
      {visible.map(row)}
      <button className="goal-new-child" onClick={()=>setEdit({goal:current,action:'Add subgoal'})}>
        <Icon name="plus" size={17}/>Add subgoal
      </button>
    </div> : completed ? <div className="goal-section">
      <h2>Completed goals</h2>
      {visible.length ? visible.map(row) : <p>No completed goals</p>}
    </div> : <>
      {!visible.length && <p className="wp-empty">No active goals</p>}
      {order.map(group=>{
        const items = visible.filter(goal=>goal.category===group)
        if (!items.length) return null
        return <section className="goal-section" key={group}>
          <h2>{group==='Follow-up' && <i className="goal-dot"/>}{group}s</h2>
          {items.map(row)}
        </section>
      })}
      {finished>0 && <button className="goals-finished" onClick={()=>change({completed:true})}>
        Completed goals · {finished}<Icon name="chevronRight" size={14}/>
      </button>}
      <form className="goal-create" onSubmit={e=>{
        e.preventDefault()
        if (!title.trim()) return
        run(service.create({title:title.trim(),category}),()=>setTitle(''))
      }}>
        <button className="goal-category" type="button" aria-label={'Goal category · '+category} aria-expanded={menu?.kind==='category'}
          onClick={e=>setMenu(menu?.kind==='category' ? undefined : {kind:'category',anchor:e.currentTarget})}>
          {category==='Follow-up' && <i className="goal-dot"/>}{category}<Icon name="chevronDown" size={14}/>
        </button>
        <input aria-label={'Create '+category.toLowerCase()} placeholder={'Create '+category.toLowerCase()} value={title}
          onChange={e=>setTitle(e.target.value)} onKeyDown={e=>{if(e.key==='Escape') setTitle('')}}/>
        <button className="round primary" type="submit" aria-label={'Add '+category} disabled={!title.trim()}>
          <Icon name="send" size={17}/>
        </button>
      </form>
    </>}

    {menu && <Popover anchor={menu.anchor} close={()=>setMenu(undefined)} className="goal-menu">
      <div onClick={()=>setMenu(undefined)}>
        {menu.kind==='goal' ? <>
          {sideChats && <button onClick={()=>discuss(menu.goal)}><Icon name="chat" size={17}/>Discuss</button>}
          <button onClick={()=>setEdit({action:'Rename',goal:menu.goal})}><Icon name="edit" size={17}/>Rename</button>
          {!menu.goal.parent && <button onClick={()=>setEdit({action:'Add subgoal',goal:menu.goal})}>
            <Icon name="plus" size={17}/>Add subgoal
          </button>}
          <button onClick={()=>run(service.update(menu.goal.id,{done:!menu.goal.done}))}>
            <Icon name={menu.goal.done?'back':'check'} size={17}/>{menu.goal.done?'Mark as active':'Mark complete'}
          </button>
          <button className="danger" onClick={()=>setEdit({action:'Delete',goal:menu.goal})}><Icon name="trash" size={17}/>Delete</button>
        </> : menu.kind==='category' ? categories.map(name=>
          <button key={name} aria-pressed={name===category} onClick={()=>setCategory(name)}>
            {name}{name===category && <Icon name="check" size={16}/>}
          </button>) : <>
          {categories.map(name=><button key={name} aria-pressed={name===first} onClick={()=>change({first:name})}>
            Show {name.toLowerCase()}s first{name===first && <Icon name="check" size={16}/>}
          </button>)}
          <hr/>
          <button aria-pressed={subtitles} onClick={()=>change({subtitles:!subtitles})}>
            Show notes{subtitles && <Icon name="check" size={16}/>}
          </button>
          <button aria-pressed={autoSort} onClick={()=>change({autoSort:!autoSort})}>
            Sort automatically{autoSort && <Icon name="check" size={16}/>}
          </button>
          <hr/>
          <button onClick={()=>change({completed:true})}>Completed goals<Icon name="chevronRight" size={15}/></button>
        </>}
      </div>
    </Popover>}
    {edit && <Dialog title={edit.action==='Delete'?'Delete goal?':edit.action} close={()=>setEdit(undefined)} className="goal-edit">
      <form onSubmit={e=>{
        e.preventDefault()
        const name = String(new FormData(e.currentTarget).get('name') ?? '').trim()
        if (edit.action==='Delete' || name) save(edit,name)
      }}>
        {edit.action!=='Rename' && <p>“{edit.goal.title}”{edit.action==='Delete' && ' will be deleted.'}</p>}
        {edit.action==='Delete' ? goals.some(goal=>goal.parent===edit.goal.id) && <p>Its subgoals will be deleted too.</p>
          : <input className="field" name="name" aria-label="Goal name" placeholder="Enter a goal name"
              defaultValue={edit.action==='Rename'?edit.goal.title:''} required pattern=".*\S.*"/>}
        <footer>
          <button type="button" onClick={()=>setEdit(undefined)}>Cancel</button>
          <button className={edit.action==='Delete'?'primary destructive':'primary'}>{edit.action==='Delete'?'Delete':'Save'}</button>
        </footer>
      </form>
    </Dialog>}
  </section>
}
