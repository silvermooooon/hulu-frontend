import { useState } from 'react'
import { Dialog } from '../ui'
import { Face } from './identity'
import { useSession } from '../data/session'
import { speaker, type RoomInput, type Member } from './model'

type DialogProps = {
  agentName: string
  close: ()=>void
} & ({create:(input:RoomInput)=>void} | {members:Member[]; save:(members:Member[])=>void})

export function RoomDialog(props:DialogProps) {
  const {directory} = useSession()
  const {people,selfId} = directory
  const creating = 'create' in props
  const [members,setMembers] = useState<Member[]>(creating?[{id:selfId,agent:false}]:props.members)
  const selected = new Map(members.map(member=>[member.id,member]))
  const [title,setTitle] = useState('')
  const [goal,setGoal] = useState('')
  return <Dialog className="room-dialog" title={creating?'新建 Room':'管理成员'} close={props.close}>
    <form className="room-form" onSubmit={e=>{
      e.preventDefault()
      if (creating) props.create({title:title.trim(),goal:goal.trim(),members})
      else props.save(members)
    }}>
      {creating && <RoomFields {...{title,setTitle,goal,setGoal}}/>}
      <div className="room-label">成员 · {members.length} 人</div>
      <div className="room-people">
        {people.map(person=>{
          const {id} = person
          const member = selected.get(id)
          const agent = speaker(directory,person.agentId,props.agentName)
          return <div className="room-person" key={id}>
            <label className="room-human">
              <input type="checkbox" checked={!!member} disabled={id===selfId} aria-label={person.name}
                onChange={()=>setMembers(member ? members.filter(m=>m.id!==id) : [...members,{id,agent:false}])}/>
              <Face person={person}/><span>{person.name}</span><small>{id===selfId?'房主':person.job}</small>
            </label>
            <label className="room-bot" title={agent.name}>
              <input type="checkbox" checked={!!member?.agent} disabled={!member} aria-label={agent.name}
                onChange={()=>setMembers(members.map(m=>m.id===id?{id,agent:!m.agent}:m))}/>
              <Face person={agent}/><span>{id===selfId?props.agentName:person.agentName}</span>
            </label>
          </div>
        })}
      </div>
      <p className="room-note">每位成员的 Agent 可单独加入，仅在被 @ 时回复。</p>
      <footer>
        <button type="button" onClick={props.close}>取消</button>
        <button className="primary" disabled={creating&&!title.trim()}>{creating?'创建 Room':'保存'}</button>
      </footer>
    </form>
  </Dialog>
}

type FieldsProps = {
  title:string; setTitle:(title:string)=>void
  goal:string; setGoal:(goal:string)=>void
}

export function RoomFields({title,setTitle,goal,setGoal}:FieldsProps) {
  return <>
    <label className="room-field">Room 名称
      <input className="field" placeholder="例如，产品发布筹备" required maxLength={40} value={title}
        onChange={e=>setTitle(e.target.value)}/>
    </label>
    <label className="room-field">目标（选填）
      <input className="field" placeholder="希望一起完成什么？" maxLength={120} value={goal}
        onChange={e=>setGoal(e.target.value)}/>
    </label>
  </>
}
