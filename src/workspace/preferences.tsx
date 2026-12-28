import { useState, type ReactNode } from 'react'
import { Avatar } from '../agent/avatar'
import { statusLabels, type Agent } from '../agent/model'
import { useSession, useSnapshot } from '../data/session'
import { useFeatures } from '../features'
import type { Preferences as Settings } from './model'
import { Dialog, Icon } from '../ui'
import './preferences.css'
import { modeNames, type WorkMode } from './workMode'
import { AppearanceOptions } from '../glass/controls'

type PreferencesProps = {
  mode: WorkMode
  color: string
  close: () => void
  logout: () => void
  signingOut: boolean
  initialSection?: 'permissions'
}

const sections = {
  general: ['General', <Icon name="settings" size={17}/>],
  browser: ['Browser', <Glyph><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></Glyph>],
  connectors: ['App connections', <Glyph><path d="m15 2-4 4 7 7 4-4m-8-6 7 7M6 9l9 9m-7-7-2 2a4 4 0 0 0 5 5l2-2M3 21l4-4M13 7l-4 4m8 0-4 4"/></Glyph>],
  computer: ['Computer use', <Glyph><rect x="2" y="3" width="20" height="14" rx="3"/><path d="M12 17v4m-5 0h10"/></Glyph>],
  files: ['File access', <Icon name="file" size={17}/>],
  permissions: ['Permissions', <Glyph><path d="M12 2 4 5v7q0 6 8 10 8-4 8-10V5L12 2Z"/><path d="m8 12 3 3 5-6"/></Glyph>],
  data: ['Data controls', <Glyph><rect x="4" y="9" width="16" height="12" rx="3"/><path d="M7 9V7a5 5 0 0 1 10 0v2M12 14v2"/></Glyph>],
  avatar: ['Agent appearance', <Icon name="reaction" size={17}/>],
} as const
type Section = keyof typeof sections
const colors = ['Default','Blue','Purple','Rose','Orange','Green','Sand','Graphite']
const fileRules = ['No access','View only','Can edit']
const modeRules = ['Always ask','Ask when needed','Never allow']
const details = {
  account:'Account', browser:'Browser mode', awake:'Keep computer awake', apps:'Blocked apps',
  web:'Default web access', scheduled:'Scheduled tasks', task:'Task permissions', data:'Review settings', folder:'Sample folder', connectors:'App connections',
}
type Detail = keyof typeof details

export function Preferences({close,logout,signingOut,initialSection,mode,color:modeColor}:PreferencesProps) {
  const {agent,directory,settings,run} = useSession()
  const features = useFeatures()
  const {browser,connectors,simulatedPermissions} = features
  const available:Record<Section,boolean> = {
    general:true, data:true, avatar:features.agentProfileEdit, connectors,
    browser:browser && simulatedPermissions, computer:simulatedPermissions, files:simulatedPermissions,
    permissions:simulatedPermissions && (browser || features.schedules || connectors),
  }
  const schedules = useSnapshot(agent).schedules.filter(task=>task.status!=='removed')
  const prefs = useSnapshot(settings)
  const folders = Object.keys(prefs.folders)
  const [taskId,pickTask] = useState<string>()
  const task = schedules.find(item=>item.id===taskId)
  const [category,select] = useState<Section>(initialSection ?? 'general')
  const section = available[category] ? category : 'general'
  const [showPage,show] = useState(!!initialSection)
  const [trail,setTrail] = useState<Detail[]>([])
  const [folder,pickFolder] = useState(0)
  const path = category!==section ? [] : trail.filter(page=>{
    if (page==='connectors') return connectors
    if (page==='scheduled' || page==='task') return features.schedules
    if (page==='web') return browser
    return true
  })
  const selected = path.at(-1)
  const title = selected==='folder' ? folders[folder] : selected==='task' ? task?.title
    : selected ? details[selected] : sections[section][0]
  function change(patch:Partial<Settings>) {
    run(settings.change(patch))
  }
  function open(detail:Detail) { setTrail([...path,detail]) }
  function back() {
    if (selected) setTrail(path.slice(0,-1))
    else show(false)
  }

  return <Dialog title="Settings" className="preferences" close={close}>
    <div className="pref-layout" data-page={showPage}>
      <nav aria-label="Settings categories">
        <div>{(Object.keys(sections) as Section[]).filter(key=>available[key]).map(key=>
          <button key={key} aria-current={section===key?'page':undefined}
            onClick={()=>{select(key);setTrail([]);show(true)}}>
            {sections[key][1]}{sections[key][0]}
          </button>)}</div>
        <button onClick={logout} disabled={signingOut} aria-busy={signingOut}>
          <Icon name="logout" size={17}/>{signingOut?'Signing out…':'Sign out'}
        </button>
      </nav>
      <section aria-label={title}>
        <div className="pref-heading">
          <button className="round" aria-label="Back" data-nested={!!selected} onClick={back}><Icon name="back" size={17}/></button>
          <h3>{title}</h3>
        </div>
        <div className="pref-body" key={selected ?? section}>
          {selected ? detailPage(selected) : sectionPage()}
        </div>
      </section>
    </div>
  </Dialog>

  function sectionPage(page:Section=section) {
    switch (page) {
      case 'general': return <>
        <div className="pref-group">
          <Row label="Account" note={modeNames[mode]} icon={<span className="pref-portrait">You</span>} onClick={()=>open('account')}/>
        </div>
        <div className="pref-group">
          <AppearanceOptions/>
          <div className="pref-row pref-colors">
            <span>{mode==='personal'?'Personal':'Team'} accent color</span>
            <div role="group" aria-label="Accent color">{colors.map(color=>
              <button key={color} title={color} aria-label={color} aria-pressed={modeColor===color}
                data-pref-color={color} onClick={()=>change(mode==='team'?{teamColor:color}:{color})}>{modeColor===color && <Icon name="check" size={15}/>}</button>
            )}</div>
          </div>
        </div>
        <Group title="Send messages">
          <Choices value={prefs.enterToSend?'Press Enter to send':'Press ⌘ + Enter or Ctrl + Enter to send'}
            options={['Press Enter to send','Press ⌘ + Enter or Ctrl + Enter to send']}
            notes={['Press Shift + Enter for a new line','Press Enter for a new line']} choose={v=>change({enterToSend:v==='Press Enter to send'})}/>
        </Group>
      </>
      case 'browser': return <>
        <Group title="Browser on this device">
          <Row label="Browser mode" value={prefs.browser} onClick={()=>open('browser')}/>
          <Row label="Default web access" value={prefs.web} onClick={()=>open('web')}/>
        </Group>
        <Example>Browser mode and website permissions are previews. Browser takeover in chat uses a built-in sample page and does not connect to your personal Chrome.</Example>
      </>
      case 'connectors': return <>
        <Group title="Workspace apps">
          {settings.connectors.map(name=>
            <Toggle key={name} label={name} values={prefs.connectors} update={connectors=>change({connectors})}/>
          )}
        </Group>
        <Example>{prefs.connectors.length} simulated app {prefs.connectors.length===1 ? 'connection' : 'connections'}. Your choices {simulatedPermissions && 'sync with Permissions and '}do not sign in to or access real accounts.</Example>
      </>
      case 'computer': return <>
        <div className="pref-group">
          <Row label="Keep computer awake" note="Choose when Hulu prevents your computer from sleeping" value={prefs.awake} onClick={()=>open('awake')}/>
        </div>
        <Group title="Manage permissions">
          <Row label="Blocked apps" value={String(prefs.blocked.length)} onClick={()=>open('apps')}/>
        </Group>
        <Example>Computer use settings are for this demo. System sleep, screen recording, and app access permissions are unchanged.</Example>
      </>
      case 'files': return <>
        <Group title="Folders">
          {folders.map((name,i)=><Row key={name} label={name} icon={<Icon name="folder" size={19}/>}
            value={prefs.folders[name]} onClick={()=>{pickFolder(i);open('folder')}}/>)}
        </Group>
        <Example>These are sample folders. Choosing an access level does not read or change files on this computer.</Example>
      </>
      case 'permissions': return <>
        {browser && <Group title="Default permissions">
          <Row label="Default web access" value={prefs.web} onClick={()=>open('web')}/>
        </Group>}
        {(features.schedules || connectors) && <Group title="Manage permissions">
          {features.schedules && <Row label="Scheduled tasks" note="Set access rules for individual tasks" value={String(schedules.length)} onClick={()=>open('scheduled')}/>}
          {connectors && <Row label="App connections" value={String(prefs.connectors.length)} onClick={()=>open('connectors')}/>}
        </Group>}
        <Example>Permission rules are for this demo and do not grant real access. Email pre-approval still needs to be handled in chat.</Example>
      </>
      case 'data': return <>
        <Group title="Current session">
          <Row label="Review current settings" note="View your workspace preferences" onClick={()=>open('data')}/>
        </Group>
        <Example>To change a preference, open its category in Settings.</Example>
      </>
      case 'avatar': return <>
        <div className="pref-avatar"><Avatar status={prefs.status} size={120}/><strong>{statusLabels[prefs.status]}</strong></div>
        <Group title="Status preview">
          <div className="pref-poses">{(Object.keys(statusLabels) as Agent['status'][]).map(state=>
            <button key={state} aria-pressed={prefs.status===state} onClick={()=>change({status:state})}>
              <Avatar status={state} size={36}/>{statusLabels[state]}
            </button>)}</div>
        </Group>
        <Example>Choose a status to preview the Agent avatar. In chat, the Agent status changes with the demo.</Example>
      </>
    }
  }

  function detailPage(page:Detail) {
    switch (page) {
      case 'account': return <>
        <div className="pref-group">
          <Row label="Identity" value={directory.people.find(person=>person.id===directory.selfId)?.name ?? 'You'}/>
          <Row label="Workspace" value={modeNames[mode]}/>
        </div>
        <Example>Sign out to end your current Hulu session.</Example>
      </>
      case 'connectors': return sectionPage('connectors')
      case 'browser': return <Group>
        <Choices value={prefs.browser} options={['Built-in browser','Preview only']} choose={browser=>change({browser})}
          notes={['View tasks in chat and take over the page.','View the Agent’s actions only.']}/>
      </Group>
      case 'awake': return <>
        <Group>
          <Choices value={prefs.awake} options={['While running','Always','Off']} choose={awake=>change({awake})}
            notes={['Keep the computer and screen awake while the Agent uses the computer and for a short time afterward.','Keep the computer awake while Hulu is running. The screen stays on only while a task is running.']}/>
        </Group>
        <Example>Demo setting only. Keeping your computer awake uses more battery.</Example>
      </>
      case 'apps': return <>
        <Group title="Choose apps to block">
          {settings.apps.map(name=>
            <Toggle key={name} label={name} values={prefs.blocked} update={blocked=>change({blocked})}/>
          )}
        </Group>
        <Example>Turn on a switch to block the corresponding sample app.</Example>
      </>
      case 'folder': return <Group title="Access level">
        <Choices options={fileRules} value={prefs.folders[folders[folder]]}
          choose={value=>change({folders:{...prefs.folders,[folders[folder]]:value}})}/>
      </Group>
      case 'web': return <Group>
        <Choices value={prefs.web} options={modeRules} choose={web=>change({web})}
          notes={['Ask for approval before visiting every website.','Ask first when a website is unfamiliar or an action may share information.','Do not allow website access.']}/>
      </Group>
      case 'scheduled': return schedules.length ? <>
        <Group title="Individual rules">
          {schedules.map(item=>{
            const rule = prefs.taskRules[item.id]
            return <Row key={item.id} label={item.title}
              note={(item.status==='enabled'?'Active':'Paused')+' · '+item.interval}
              value={!rule || rule==='Use default'?prefs.web:rule}
              onClick={()=>{pickTask(item.id);open('task')}}/>
          })}
        </Group>
        <Example>Tasks without an individual rule use the default web access setting.</Example>
      </> : <Example>No scheduled tasks</Example>
      case 'task': return task && <Group title="Web access">
        <Choices options={['Use default',...modeRules]} notes={['Current setting: '+prefs.web]}
          value={prefs.taskRules[task.id] ?? 'Use default'}
          choose={value=>change({taskRules:{...prefs.taskRules,[task.id]:value}})}/>
      </Group>
      case 'data': return <Group title="Current settings">
        <Row label="Accent color" value={modeColor}/>
        {available.browser && <>
          <Row label="Browser mode" value={prefs.browser}/>
          <Row label="Web access" value={prefs.web}/>
        </>}
        {simulatedPermissions && features.schedules && schedules.map(item=>
          <Row key={item.id} label={item.title} value={prefs.taskRules[item.id] ?? 'Use default'}/>)}
        {available.computer && <Row label="Keep computer awake" value={prefs.awake}/>}
        {connectors && <Row label="App connections" value={prefs.connectors.join(', ') || 'None'}/>}
        {available.computer && <Row label="Blocked apps" value={prefs.blocked.join(', ') || 'None'}/>}
      </Group>
    }
  }
}

function Glyph({children}:{children:ReactNode}) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
}

function Example({children}:{children:ReactNode}) {
  return <p className="pref-note">{children}</p>
}

function Group({title,children}:{title?:string;children:ReactNode}) {
  return <div>{title && <h4>{title}</h4>}<div className="pref-group">{children}</div></div>
}

function Row({label,note,value,icon,onClick}:{label:string;note?:string;value?:string;icon?:ReactNode;onClick?:()=>void}) {
  const content = <>{icon}<span>{label}{note && <small>{note}</small>}</span>{value && <em>{value}</em>}</>
  return onClick ? <button className="pref-row" onClick={onClick}>{content}<Icon name="chevronRight" size={15}/></button>
    : <div className="pref-row">{content}</div>
}

function Choices({options,value,choose,notes=[]}:{options:string[];value:string;choose:(v:string)=>void;notes?:string[]}) {
  return options.map((item,i)=><label className="pref-row" key={item}>
    <span>{item}{notes[i] && <small>{notes[i]}</small>}</span>
    <input type="radio" name="preference" checked={value===item} onChange={()=>choose(item)}/>
  </label>)
}

function Toggle({label,values,update}:{label:string;values:string[];update:(values:string[])=>void}) {
  const on = values.includes(label)
  return <button className="pref-row" role="switch" aria-checked={on}
    onClick={()=>update(on?values.filter(v=>v!==label):[...values,label])}>
    <span>{label}</span><i/>
  </button>
}

export function Login({ login }: { login: () => void }) {
  return (
    <main className="hulu-login">
      <Avatar status="idle" size={96} />
      <h1>Welcome to Hulu</h1>
      <button onClick={login}>Sign in to demo account</button>
    </main>
  )
}
