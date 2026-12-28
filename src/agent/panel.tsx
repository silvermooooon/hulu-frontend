import { useState, type ReactNode } from 'react'
import { Avatar } from './avatar'
import { statusLabels, type Activity, type Agent, type Profile as AgentProfile } from './model'
import { useSession, useSnapshot } from '../data/session'
import { useFeatures } from '../features'
import { Icon } from '../ui'
import { SegmentMark } from '../motion/selection'
import type { Work } from '../work/useWork'
import { activityGroups, approvalGroups } from './history'
import './panel.css'
import { Schedule, ActivityDetail, type ActivityLinks } from './activity'

type PanelProps = {
  agent: Agent
  close: () => void
  toast: (text: string) => void
}

const tabIcons = {
  tasks: <><path d="M8 5h13M8 12h13M8 19h13"/><path strokeWidth="2.8" d="M3 5h.1M3 12h.1M3 19h.1"/></>,
  approvals: <><path d="m12 1.7 8.2 2v9.6c0 4.6-4.3 6.8-8.2 9-3.9-2.2-8.2-4.4-8.2-9V3.7l8.2-2Z"/><path d="m8 12 3 3 5-6.4"/></>,
  identity: <path d="M3.6 6.3a10.6 10.6 0 0 1 16.8 0M6.1 21.6C4.6 18.7 4.6 15.9 4.6 13a7.4 7.4 0 0 1 14.8 0c0 1.1.6 2.1 1.8 2.8M10.6 22.3c-1.9-2.6-2.7-5.8-2.7-9.3a4.1 4.1 0 1 1 8.2 0c0 2.2 1.1 4.4 3.3 5.8M12 13c0 3.4 1.3 6.1 4.1 8.4"/>,
  inbox: <><rect x="1.7" y="3.7" width="20.6" height="16.6" rx="3.8"/><path d="m2.4 5.5 8 7.3c1 .9 2.2.9 3.2 0l8-7.3M2.6 18.8l6.8-6.6m5.2 0 6.8 6.6"/></>,
}
type Tab = keyof typeof tabIcons
const tabLabels:Record<Tab,string> = {
  tasks:'Tasks and activity', approvals:'Approvals', identity:'Identity', inbox:'Inbox',
}
const tabs = Object.keys(tabIcons) as Tab[]
const statuses = Object.keys(statusLabels) as Agent['status'][]

type ApprovalProps = {work:Pick<Work,'items'|'open'>}

export function AgentPanel({ agent, close, toast, work, ...links }: PanelProps & ApprovalProps & ActivityLinks) {
  const [tab, setTab] = useState<Tab>('tasks')
  return (
    <section className="agent-panel" aria-label="Agent panel">
      <button className="ap-close" aria-label="Close Agent panel" title="Close" onClick={close}>
        <Icon name="close" size={20} />
      </button>
      <div className="ap-scroll">
        <Profile agent={agent} />
        <div className="ap-switch">
          <div className="ap-tabs" role="group" aria-label="Agent tabs">
            <SegmentMark index={tabs.indexOf(tab)} count={tabs.length}/>
            {tabs.map(label => (
              <button key={label} aria-label={tabLabels[label]} aria-pressed={tab === label}
                onClick={() => setTab(label)}>
                <Glyph>{tabIcons[label]}</Glyph>
              </button>
            ))}
          </div>
        </div>
        <div className="ap-content" key={tab}>
          {tab === 'tasks' && <Tasks work={work} {...links} />}
          {tab === 'approvals' && <Approvals work={work} />}
          {tab === 'identity' && <Identity toast={toast} />}
          {tab === 'inbox' && (
            <div className="ap-empty"><Glyph size={36}>{tabIcons.inbox}</Glyph>Inbox is empty</div>
          )}
        </div>
      </div>
    </section>
  )
}

function Glyph({ children, size = 16 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

function Profile({ agent }: Pick<PanelProps, 'agent'>) {
  const {agent:service,run} = useSession()
  const {agentProfileEdit} = useFeatures()
  const [open, setOpen] = useState(false)
  const avatar = <span className="ap-avatar"><Avatar status={agent.status} size={128} /></span>
  return (
    <div className="ap-profile">
      <div className="ap-picker"
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
        }}
        onKeyDown={event => {
          if (event.key === 'Escape' && open) {
            event.stopPropagation()
            setOpen(false)
          }
        }}>
        {agentProfileEdit ? <button className="ap-presence" title="Change Agent status" aria-label="Change Agent status"
          aria-expanded={open} onClick={event => {
            event.currentTarget.focus()
            setOpen(!open)
          }}>
          {avatar}
          <span className="ap-edit"><Icon name="edit" size={16} /></span>
        </button> : avatar}
        {agentProfileEdit && open && (
          <div className="ap-options" onMouseDown={event => event.preventDefault()}>
            <div>Demo status</div>
            {statuses.map(status => (
              <button key={status} aria-pressed={agent.status === status} onClick={() => {
                setOpen(false)
                run(service.change({status}))
              }}>
                {statusLabels[status]}<Icon name="check" size={16} />
              </button>
            ))}
          </div>
        )}
      </div>
      <h2 className="ap-name">{agent.name}</h2>
      <div className="ap-status">
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="7.7" fill={agent.status === 'offline' ? '#93979c' : '#008400'}/>
          <path fill="white" d="M9.3 2.9 4.6 8.7h3L7 13.2l4.7-6.1H8.6Z"/>
        </svg>
        {statusLabels[agent.status]}
      </div>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="ap-group" open>
      <summary>{title}<Icon name="chevronDown" size={17} /></summary>
      {children}
    </details>
  )
}

function Tasks({ work, onLocate, onPermissions, onDraft, threads }: ApprovalProps & ActivityLinks) {
  const {schedules} = useFeatures()
  const {agent} = useSession()
  const {activities} = useSnapshot(agent)
  const [selected, select] = useState<Activity>()
  return (
    <>
      {schedules && <Schedule onPermissions={onPermissions} onDraft={onDraft}/>}
      {activityGroups(work.items,activities).map(([date, entries]) => (
        <Group key={date} title={date}>
          {entries.map(entry => (
            <button key={entry.origin ? JSON.stringify(entry.origin) : entry.title} className="ap-row at-row" onClick={()=>select(entry)}>
              <span className="ap-mark">
                {entry.waiting ? <Icon name="clock"/> :
                  <Glyph size={20}><circle cx="12" cy="12" r="9"/><path d="m7.7 12.5 3.2 3.5 5.4-7.5"/></Glyph>}
              </span>
              <span><strong>{entry.title}</strong>{entry.detail}<time>{entry.time}</time></span>
            </button>
          ))}
        </Group>
      ))}
      {selected && <ActivityDetail entry={selected} threads={threads} onLocate={onLocate} close={()=>select(undefined)}/>}
    </>
  )
}

function Approvals({work}:ApprovalProps) {
  const {agent} = useSession()
  const {approvals} = useSnapshot(agent)
  const groups = approvalGroups(work.items,approvals)
  return groups.map(([date, entries]) => (
    <Group key={date} title={date}>
      {entries.map(([title, result, time, detail, itemKey]) => (
        <details className="ap-approval" key={itemKey || title}>
          <summary className="ap-row">
            <span className="ap-mark"><Glyph size={19}>{tabIcons.approvals}</Glyph></span>
            <span><strong>{title}</strong>{result} · {time}</span>
            <Icon name="chevronDown" size={16} />
          </summary>
          <p>{detail}
            {itemKey && <button className="approval-open" onClick={()=>work.open(itemKey)}>
              {work.items.find(item=>item.key===itemKey)?.result?'View details':'Handle request'}
            </button>}
          </p>
        </details>
      ))}
    </Group>
  ))
}

function Identity({toast}:Pick<PanelProps,'toast'>) {
  const {agentProfileEdit} = useFeatures()
  const {agent,run} = useSession()
  const {profile} = useSnapshot(agent)
  const initial:Omit<AgentProfile,'status'> = {name:profile.name,persona:profile.persona,memory:profile.memory}
  const [edits, setDraft] = useState(initial)
  const draft = agentProfileEdit ? edits : initial
  const dirty = draft.name !== initial.name || draft.persona !== initial.persona || draft.memory !== initial.memory
  return (
    <form className="ap-identity" onReset={() => setDraft(initial)}
      onSubmit={event => {
        event.preventDefault()
        if (!agentProfileEdit) return
        const data = {...draft,name:draft.name.trim()}
        run(agent.change(data),()=>{
          setDraft(data)
          toast('Identity saved.')
        })
      }}>
      <label>Name
        <input maxLength={18} required readOnly={!agentProfileEdit} value={draft.name}
          onChange={event => setDraft({ ...draft, name: event.target.value })} />
      </label>
      <label>Persona
        <textarea rows={4} readOnly={!agentProfileEdit} value={draft.persona}
          onChange={event => setDraft({ ...draft, persona: event.target.value })} />
      </label>
      <label>Memory
        <textarea rows={3} readOnly={!agentProfileEdit} value={draft.memory}
          onChange={event => setDraft({ ...draft, memory: event.target.value })} />
      </label>
      {agentProfileEdit && <div>
        <button type="reset">Cancel</button>
        <button type="submit" disabled={!dirty || !draft.name.trim()}>Save</button>
      </div>}
    </form>
  )
}
