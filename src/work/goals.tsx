import { useState } from 'react'
import type { StartDiscussion } from '../chat/model'
import { useSession, useSnapshot } from '../data/session'
import type { Category, Goal } from './model'
import { Dialog, Icon, Popover } from '../ui'
import './goals.css'

const categories = ['追踪', '目标'] as const

export type GoalView = {
  selected?: string
  completed: boolean
  first: Category
  subtitles: boolean
  autoSort: boolean
}

export const initialGoalView:GoalView = {
  completed:false,first:'追踪',subtitles:true,autoSort:false,
}

type Menu = {anchor:HTMLElement; kind:'options'|'category'} | {anchor:HTMLElement; kind:'goal'; goal:Goal}
type Edit = {action:'重命名'|'添加子目标'|'删除'; goal:Goal}

export function Goals({onDiscuss,view,setView}:{
  onDiscuss:StartDiscussion
  view:GoalView
  setView:(next:GoalView)=>void
}) {
  const {goals:service,run} = useSession()
  const goals = useSnapshot(service)
  const [category,setCategory] = useState<Category>('目标')
  const [title,setTitle] = useState('')
  const [menu,setMenu] = useState<Menu>()
  const [edit,setEdit] = useState<Edit>()
  const {selected,completed,first,subtitles,autoSort} = view
  const current = goals.find(goal=>goal.id===selected)
  const order = first==='追踪' ? categories : [...categories].reverse()
  const visible = goals.filter(goal=>goal.parent===selected && (current || !!goal.done===completed))
  if (autoSort) visible.sort((a,b)=>Number(!!a.done)-Number(!!b.done) || a.title.localeCompare(b.title,'zh-CN'))
  const finished = goals.filter(goal=>!goal.parent && goal.done).length

  function change(patch:Partial<GoalView>) {
    setView({...view,...patch})
  }
  function discuss(goal:Goal) {
    const steps = goals.filter(g=>g.parent===goal.id && !g.done).map(g=>'• '+g.title)
    const context = [goal.note,...steps].filter(Boolean).join('\n')
    onDiscuss(goal.title, ['我们来讨论一下「'+goal.title+'」。',context,'请帮我梳理下一步。'].filter(Boolean).join('\n\n'))
  }
  function save({action,goal}:Edit, name:string) {
    const request = action==='删除' ? service.remove(goal.id)
      : action==='添加子目标' ? service.create({title:name,category:goal.category,parent:goal.id})
      : service.update(goal.id,{title:name})
    run(request,()=>{
      if (action==='删除' && goal.id===selected) change({selected:undefined})
      if (action==='添加子目标') change({selected:goal.id})
      setEdit(undefined)
    })
  }

  function more(goal:Goal) {
    return <button className="round goal-more" aria-label={goal.title+'的更多选项'}
      aria-expanded={menu?.kind==='goal' && menu.goal.id===goal.id}
      onClick={e=>setMenu(menu?.anchor===e.currentTarget ? undefined : {kind:'goal',goal,anchor:e.currentTarget})}>
      <Icon name="more" size={18}/>
    </button>
  }

  function row(goal:Goal) {
    return <div key={goal.id} className="goal-row" data-done={!!goal.done}>
      <button className="goal-mark" role="checkbox" aria-checked={!!goal.done}
        aria-label={(goal.done?'恢复进行中':'标为完成')+' · '+goal.title}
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

  return <section className="goals-view" aria-label="目标">
    {current || completed ? <div className="goals-toolbar">
      <button className="goals-back" onClick={()=>change(current ? {selected:undefined} : {completed:false})}>
        <Icon name="back" size={16}/>{current && completed?'已完成的目标':'返回目标列表'}
      </button>
      {current && more(current)}
    </div> : <button className="round goals-options" aria-label="目标显示选项" aria-expanded={menu?.kind==='options'}
      onClick={e=>setMenu(menu?.kind==='options'?undefined:{kind:'options',anchor:e.currentTarget})}>
      <Icon name="more" size={19}/>
    </button>}

    {current ? <div className="goal-detail">
      <h2>{current.title}</h2>
      {current.note && <p>{current.note}</p>}
      <div className="goal-actions">
        <button onClick={()=>discuss(current)}><Icon name="chat" size={16}/>讨论</button>
        <button onClick={()=>run(service.update(current.id,{done:!current.done}))}>
          <Icon name={current.done?'back':'check'} size={16}/>{current.done?'恢复进行中':'标为完成'}
        </button>
      </div>
      <h3>子目标{visible.length>0 && <span>{visible.filter(goal=>goal.done).length} / {visible.length}</span>}</h3>
      {visible.map(row)}
      <button className="goal-new-child" onClick={()=>setEdit({goal:current,action:'添加子目标'})}>
        <Icon name="plus" size={17}/>添加子目标
      </button>
    </div> : completed ? <div className="goal-section">
      <h2>已完成的目标</h2>
      {visible.length ? visible.map(row) : <p>暂无已完成的目标</p>}
    </div> : <>
      {order.map(group=>{
        const items = visible.filter(goal=>goal.category===group)
        return <section className="goal-section" key={group}>
          <h2>{group==='追踪' && <i className="goal-dot"/>}{group}</h2>
          {items.length ? items.map(row) : <p>暂无{group}</p>}
        </section>
      })}
      {finished>0 && <button className="goals-finished" onClick={()=>change({completed:true})}>
        已完成的目标 · {finished}<Icon name="chevronRight" size={14}/>
      </button>}
      <form className="goal-create" onSubmit={e=>{
        e.preventDefault()
        if (!title.trim()) return
        run(service.create({title:title.trim(),category}),()=>setTitle(''))
      }}>
        <button className="goal-category" type="button" aria-label={'目标分类 · '+category} aria-expanded={menu?.kind==='category'}
          onClick={e=>setMenu(menu?.kind==='category' ? undefined : {kind:'category',anchor:e.currentTarget})}>
          {category==='追踪' && <i className="goal-dot"/>}{category}<Icon name="chevronDown" size={14}/>
        </button>
        <input aria-label={'创建'+category} placeholder={'创建'+category} value={title}
          onChange={e=>setTitle(e.target.value)} onKeyDown={e=>{if(e.key==='Escape') setTitle('')}}/>
        <button className="round primary" type="submit" aria-label={'添加'+category} disabled={!title.trim()}>
          <Icon name="send" size={17}/>
        </button>
      </form>
    </>}

    {menu && <Popover anchor={menu.anchor} close={()=>setMenu(undefined)} className="goal-menu">
      <div onClick={()=>setMenu(undefined)}>
        {menu.kind==='goal' ? <>
          <button onClick={()=>discuss(menu.goal)}><Icon name="chat" size={17}/>讨论</button>
          <button onClick={()=>setEdit({action:'重命名',goal:menu.goal})}><Icon name="edit" size={17}/>重命名</button>
          {!menu.goal.parent && <button onClick={()=>setEdit({action:'添加子目标',goal:menu.goal})}>
            <Icon name="plus" size={17}/>添加子目标
          </button>}
          <button onClick={()=>run(service.update(menu.goal.id,{done:!menu.goal.done}))}>
            <Icon name={menu.goal.done?'back':'check'} size={17}/>{menu.goal.done?'恢复进行中':'已完成'}
          </button>
          <button className="danger" onClick={()=>setEdit({action:'删除',goal:menu.goal})}><Icon name="trash" size={17}/>删除</button>
        </> : menu.kind==='category' ? categories.map(name=>
          <button key={name} aria-pressed={name===category} onClick={()=>setCategory(name)}>
            {name}{name===category && <Icon name="check" size={16}/>}
          </button>) : <>
          {categories.map(name=><button key={name} aria-pressed={name===first} onClick={()=>change({first:name})}>
            优先显示{name}{name===first && <Icon name="check" size={16}/>}
          </button>)}
          <hr/>
          <button aria-pressed={subtitles} onClick={()=>change({subtitles:!subtitles})}>
            显示辅助字幕{subtitles && <Icon name="check" size={16}/>}
          </button>
          <button aria-pressed={autoSort} onClick={()=>change({autoSort:!autoSort})}>
            自动排序{autoSort && <Icon name="check" size={16}/>}
          </button>
          <hr/>
          <button onClick={()=>change({completed:true})}>已完成的目标<Icon name="chevronRight" size={15}/></button>
        </>}
      </div>
    </Popover>}
    {edit && <Dialog title={edit.action==='删除'?'删除目标？':edit.action} close={()=>setEdit(undefined)} className="goal-edit">
      <form onSubmit={e=>{
        e.preventDefault()
        const name = String(new FormData(e.currentTarget).get('name') ?? '').trim()
        if (edit.action==='删除' || name) save(edit,name)
      }}>
        {edit.action!=='重命名' && <p>「{edit.goal.title}」{edit.action==='删除' && '将从本次演示中移除。'}</p>}
        {edit.action==='删除' ? goals.some(goal=>goal.parent===edit.goal.id) && <p>其子目标也会一并删除。</p>
          : <input className="field" name="name" aria-label="目标名称" placeholder="输入目标名称"
              defaultValue={edit.action==='重命名'?edit.goal.title:''} required pattern=".*\S.*"/>}
        <footer>
          <button type="button" onClick={()=>setEdit(undefined)}>取消</button>
          <button className={edit.action==='删除'?'primary destructive':'primary'}>{edit.action==='删除'?'删除':'保存'}</button>
        </footer>
      </form>
    </Dialog>}
  </section>
}
