import { useState } from 'react'
import { useSession } from '../data/session'
import { attachmentRef, messageFiles, messageStamp, type Thread } from '../chat/model'
import { Dialog, Icon } from '../ui'
import { SegmentMark } from '../motion/selection'
import { RoomDialog, RoomFields } from './form'
import { Face, RoomStack } from './identity'
import { counts, participants, speaker, type Member } from './model'

type PanelProps = {
  current:Thread
  agentName:string
  close:()=>void
  openFile:(messageId:string,fileId?:string)=>void
  locate:(id:string)=>void
  onMembersSaved:(selected:Member[],previous:Member[])=>void
  archive:()=>void
}

const tabs = ['Overview','Members','Files'] as const

export function RoomPanel({current,agentName,close,openFile,locate,onMembersSaved,archive}:PanelProps) {
  const {directory,chat,run} = useSession()
  const {members,owner,goal} = current.room!
  const mine = owner===directory.selfId
  const [tab,setTab] = useState<typeof tabs[number]>('Overview')
  const [modal,setModal] = useState<'members'|'archive'>()
  const files = tab==='Files' ? current.messages.slice().reverse().flatMap(message=>
    messageFiles(message).map(file=>({message,file,ref:attachmentRef(current.id,message,file)}))
  ) : []
  return <section className="room-panel" aria-label="Room details">
    <header><h2>Room details</h2>
      <button className="round" aria-label="Close Room details" onClick={close}><Icon name="close" size={18}/></button>
    </header>
    <div className="room-tabs" role="group" aria-label="Room tabs">
      <SegmentMark index={tabs.indexOf(tab)} count={tabs.length}/>
      {tabs.map(label=><button key={label} aria-pressed={tab===label} onClick={()=>setTab(label)}>{label}</button>)}
    </div>
    <div className="room-body" key={tab}>
      {tab==='Overview' && <div className="room-info">
        <div className="room-summary">
          <RoomStack members={members}/><h3>{current.title}</h3><p>{counts(members)}</p>
        </div>
        <dl className="room-facts">
          <div><dt>Goal</dt><dd>{goal || 'Not set'}</dd></div>
          <div><dt>Owner</dt><dd>{directory.people.find(p=>p.id===owner)!.name}</dd></div>
        </dl>
        {mine ? <>
          <RoomEditor title={current.title} goal={goal}
            save={(title,goal)=>chat.rename(current.id,title,goal)}/>
          <button className="room-action danger" onClick={()=>setModal('archive')}>
            <Icon name="archive" size={17}/>Archive Room
          </button>
        </> : <p className="room-note">Only the owner can edit Room details and manage members.</p>}
      </div>}
      {tab==='Members' && <>
        <div className="room-label">{counts(members)}
          {mine && <button onClick={()=>setModal('members')}>Manage members</button>}
        </div>
        <div className="room-roster">
          {participants(directory,members,agentName).map(person=>
            <div className="room-member" key={person.id}>
              <Face person={person}/><span>{person.name}</span>
              {person.ai && <span className="room-ai">AI</span>}
              <small>{person.id===owner?'Owner':person.ai?'@'+person.mention:person.detail}</small>
            </div>
          )}
        </div>
        <p className="room-note">Only Agents in this Room can be mentioned. Their replies use this Room's discussion as context.</p>
      </>}
      {tab==='Files' && <>
        <div className="room-label">Room files · {files.length}</div>
        <div className="room-files">
          {files.map(({message,file,ref})=><div key={JSON.stringify(ref)} className="room-file">
            <button onClick={()=>openFile(ref.messageId,ref.fileId)} title={file.name}>
              <Icon name="file" size={21}/>
              <span>{file.name}<small>{[message.senderId && speaker(directory,message.senderId,agentName).name,messageStamp(message)].filter(Boolean).join(' · ')}</small></span>
            </button>
            <button className="round" title="Find message" aria-label={'Find message '+file.name} onClick={()=>locate(ref.messageId)}>
              <Icon name="locate" size={17}/>
            </button>
          </div>)}
        </div>
        {!files.length && <p className="empty-note">Files shared in this Room will appear here.</p>}
      </>}
    </div>
    {modal==='members' && <RoomDialog {...{members,agentName}} close={()=>setModal(undefined)}
      save={selected=>run(chat.members(current.id,selected),()=>{
        setModal(undefined)
        onMembersSaved(selected,members)
      })}/>}
    {modal==='archive' && <Dialog title="Archive Room?" close={()=>setModal(undefined)}>
      <p>"{current.title}" will be hidden from the chat list and search. In-progress replies will stop. You can restore its messages and files from Archived.</p>
      <footer>
        <button onClick={()=>setModal(undefined)}>Cancel</button>
        <button className="primary destructive" onClick={archive}>Archive Room</button>
      </footer>
    </Dialog>}
  </section>
}

function RoomEditor(props:{title:string; goal:string; save:(title:string,goal:string)=>Promise<void>}) {
  const {run} = useSession()
  const [editing,setEditing] = useState(false)
  const [title,setTitle] = useState(props.title)
  const [goal,setGoal] = useState(props.goal)
  if (!editing) return <button className="room-action" onClick={()=>{
    setTitle(props.title)
    setGoal(props.goal)
    setEditing(true)
  }}><Icon name="edit" size={17}/>Edit Room</button>
  return <form className="room-form" onSubmit={e=>{
    e.preventDefault()
    run(props.save(title.trim(),goal.trim()),()=>setEditing(false))
  }}>
    <RoomFields {...{title,setTitle,goal,setGoal}}/>
    <footer>
      <button type="button" onClick={()=>setEditing(false)}>Cancel</button>
      <button className="primary" disabled={!title.trim()}>Save</button>
    </footer>
  </form>
}
