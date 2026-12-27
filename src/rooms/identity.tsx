import { Avatar } from '../agent/avatar'
import { useSession } from '../data/session'
import type { Member, Speaker } from './model'

export function Face({person,thinking}:{person:Pick<Speaker,'tone'|'name'>; thinking?:boolean}) {
  return <span className="room-face" data-tone={person.tone} aria-hidden="true">
    {person.tone==='ai' ? <Avatar status={thinking?'thinking':'idle'} size={28}/> : person.name[0]}
  </span>
}

export function RoomStack({members}:{members:Member[]}) {
  const {directory} = useSession()
  return <span className="room-stack">
    {members.slice(0,3).map(({id})=><Face key={id} person={directory.people.find(p=>p.id===id)!}/>)}
  </span>
}
