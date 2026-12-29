import { useState } from 'react'
import { Dialog } from '../ui'
import { Face } from './identity'
import { useSession } from '../data/session'
import { speaker, type RoomInput, type Member } from './model'

export const roomAgentNote = 'Agents reply only to @mentions and use this Room’s messages as context.'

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
  return <Dialog className="room-dialog" title={creating?'Create Room':'Manage members'} close={props.close}>
    <form className="room-form" onSubmit={e=>{
      e.preventDefault()
      if (creating) props.create({title:title.trim(),goal:goal.trim(),members})
      else props.save(members)
    }}>
      {creating && <RoomFields {...{title,setTitle,goal,setGoal}}/>}
      <div className="room-people">
        <div className="room-columns">
          <span>Members <small>{members.length}</small></span>
          <span>Agents <small>{members.filter(member=>member.agent).length}</small></span>
        </div>
        {people.map(person=>{
          const {id} = person
          const member = selected.get(id)
          const agent = speaker(directory,person.agentId,props.agentName)
          return <div className="room-person" key={id}>
            <label className="room-human">
              <input type="checkbox" checked={!!member} disabled={id===selfId} aria-label={person.name}
                onChange={()=>setMembers(member ? members.filter(m=>m.id!==id) : [...members,{id,agent:false}])}/>
              <Face person={person}/><span>{person.name}<small>{id===selfId?'Owner':person.job}</small></span>
            </label>
            <label className="room-bot" title={agent.name}>
              <input type="checkbox" checked={!!member?.agent} disabled={!member} aria-label={agent.name}
                onChange={()=>setMembers(members.map(m=>m.id===id?{id,agent:!m.agent}:m))}/>
              <Face person={agent}/><span>{id===selfId?props.agentName:person.agentName}</span>
            </label>
          </div>
        })}
      </div>
      <p className="room-note">{roomAgentNote}</p>
      <footer>
        <button type="button" onClick={props.close}>Cancel</button>
        <button className="primary" disabled={creating&&!title.trim()}>{creating?'Create Room':'Save'}</button>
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
    <label className="room-field">Room name
      <input className="field" required maxLength={40} value={title}
        onChange={e=>setTitle(e.target.value)}/>
    </label>
    <label className="room-field">Goal (optional)
      <input className="field" maxLength={120} value={goal}
        onChange={e=>setGoal(e.target.value)}/>
    </label>
  </>
}
