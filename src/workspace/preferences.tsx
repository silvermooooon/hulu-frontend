import { useState, type ReactNode } from 'react'
import { Avatar } from '../agent/avatar'
import { statusLabels, type Agent } from '../agent/model'
import { useSession, useSnapshot } from '../data/session'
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
  initialSection?: 'permissions'
}

const sections = {
  general: ['通用', <Icon name="settings" size={17}/>],
  browser: ['浏览器', <Glyph><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></Glyph>],
  connectors: ['连接器', <Glyph><path d="m15 2-4 4 7 7 4-4m-8-6 7 7M6 9l9 9m-7-7-2 2a4 4 0 0 0 5 5l2-2M3 21l4-4M13 7l-4 4m8 0-4 4"/></Glyph>],
  computer: ['电脑使用', <Glyph><rect x="2" y="3" width="20" height="14" rx="3"/><path d="M12 17v4m-5 0h10"/></Glyph>],
  files: ['文件系统访问权限', <Icon name="file" size={17}/>],
  permissions: ['权限', <Glyph><path d="M12 2 4 5v7q0 6 8 10 8-4 8-10V5L12 2Z"/><path d="m8 12 3 3 5-6"/></Glyph>],
  data: ['数据控制', <Glyph><rect x="4" y="9" width="16" height="12" rx="3"/><path d="M7 9V7a5 5 0 0 1 10 0v2M12 14v2"/></Glyph>],
  avatar: ['智能体外观', <Icon name="reaction" size={17}/>],
} as const
type Section = keyof typeof sections
const colors = ['默认','蓝色','紫色','玫红','橙色','绿色','米色','石墨']
const fileRules = ['无权访问','只读','允许编辑']
const modeRules = ['始终询问','仅在需要时询问','禁止访问']
const details = {
  account:'演示账户', browser:'浏览器模式', awake:'让电脑保持唤醒', apps:'被屏蔽的应用',
  web:'网页访问默认行为', scheduled:'预定任务', task:'任务权限', data:'查看本次设置', folder:'示例文件夹', connectors:'连接器',
}
type Detail = keyof typeof details

export function Preferences({close,logout,initialSection,mode,color:modeColor}:PreferencesProps) {
  const {agent,settings,run} = useSession()
  const schedules = useSnapshot(agent).schedules.filter(task=>task.status!=='removed')
  const prefs = useSnapshot(settings)
  const folders = Object.keys(prefs.folders)
  const [taskId,pickTask] = useState<string>()
  const task = schedules.find(item=>item.id===taskId)
  const [section,select] = useState<Section>(initialSection ?? 'general')
  const [showPage,show] = useState(!!initialSection)
  const [trail,setTrail] = useState<Detail[]>([])
  const [folder,pickFolder] = useState(0)
  const selected = trail.at(-1)
  const title = selected==='folder' ? folders[folder] : selected==='task' ? task?.title
    : selected ? details[selected] : sections[section][0]
  function change(patch:Partial<Settings>) {
    run(settings.change(patch))
  }
  function open(detail:Detail) { setTrail([...trail,detail]) }
  function back() {
    if (selected) setTrail(trail.slice(0,-1))
    else show(false)
  }

  return <Dialog title="设置" className="preferences" close={close}>
    <div className="pref-layout" data-page={showPage}>
      <nav aria-label="设置分类">
        <div>{(Object.keys(sections) as Section[]).map(key=>
          <button key={key} aria-current={section===key?'page':undefined}
            onClick={()=>{select(key);setTrail([]);show(true)}}>
            {sections[key][1]}{sections[key][0]}
          </button>)}</div>
        <button onClick={logout}><Icon name="logout" size={17}/>退出登录</button>
      </nav>
      <section aria-label={title}>
        <div className="pref-heading">
          <button className="round" aria-label="返回" data-nested={!!selected} onClick={back}><Icon name="back" size={17}/></button>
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
          <Row label="演示账户" note={modeNames[mode]} icon={<span className="pref-portrait">我</span>} onClick={()=>open('account')}/>
        </div>
        <div className="pref-group">
          <AppearanceOptions/>
          <div className="pref-row pref-colors">
            <span>{mode==='personal'?'个人':'协作'}主题颜色</span>
            <div role="group" aria-label="主题颜色">{colors.map(color=>
              <button key={color} title={color} aria-label={color} aria-pressed={modeColor===color}
                data-pref-color={color} onClick={()=>change(mode==='team'?{teamColor:color}:{color})}>{modeColor===color && <Icon name="check" size={15}/>}</button>
            )}</div>
          </div>
        </div>
        <Group title="发送消息">
          <Choices value={prefs.enterToSend?'按 Enter 发送':'按 ⌘ + Enter 或 Ctrl + Enter 发送'}
            options={['按 Enter 发送','按 ⌘ + Enter 或 Ctrl + Enter 发送']}
            notes={['按 Shift + Enter 换行','按 Enter 换行']} choose={v=>change({enterToSend:v==='按 Enter 发送'})}/>
        </Group>
      </>
      case 'browser': return <>
        <Group title="这台设备上的浏览器">
          <Row label="浏览器模式" value={prefs.browser} onClick={()=>open('browser')}/>
          <Row label="网页访问默认行为" value={prefs.web} onClick={()=>open('web')}/>
        </Group>
        <Example>浏览器模式和网站权限仅供预览。聊天中的浏览器接管使用内置示例页，不会连接个人 Chrome。</Example>
      </>
      case 'connectors': return <>
        <Group title="工作区应用">
          {settings.connectors.map(name=>
            <Toggle key={name} label={name} values={prefs.connectors} update={connectors=>change({connectors})}/>
          )}
        </Group>
        <Example>已模拟连接 {prefs.connectors.length} 个应用。选择会同步到「权限」，不会登录或访问真实账户。</Example>
      </>
      case 'computer': return <>
        <div className="pref-group">
          <Row label="让电脑保持唤醒" note="选择何时让 Hulu 防止电脑进入睡眠状态" value={prefs.awake} onClick={()=>open('awake')}/>
        </div>
        <Group title="管理权限">
          <Row label="被屏蔽的应用" value={prefs.blocked.length+' 个'} onClick={()=>open('apps')}/>
        </Group>
        <Example>仅演示电脑使用偏好。系统的睡眠、屏幕录制和应用访问权限不会改变。</Example>
      </>
      case 'files': return <>
        <Group title="文件夹">
          {folders.map((name,i)=><Row key={name} label={name} icon={<Icon name="folder" size={19}/>}
            value={prefs.folders[name]} onClick={()=>{pickFolder(i);open('folder')}}/>)}
        </Group>
        <Example>以上为示例目录，选择访问级别不会读取或修改本机文件。</Example>
      </>
      case 'permissions': return <>
        <Group title="默认权限">
          <Row label="网页访问默认行为" value={prefs.web} onClick={()=>open('web')}/>
        </Group>
        <Group title="管理权限">
          <Row label="预定任务" note="为指定任务单独设置访问方式" value={schedules.length+' 项'} onClick={()=>open('scheduled')}/>
          <Row label="连接器" value={prefs.connectors.length+' 个应用'} onClick={()=>open('connectors')}/>
        </Group>
        <Example>仅演示权限规则，不会发放真实授权。邮件预审批仍需在聊天中单独处理。</Example>
      </>
      case 'data': return <>
        <Group title="本次会话">
          <Row label="查看本次设置" note="预览当前页面保存的偏好" onClick={()=>open('data')}/>
        </Group>
        <Example>对话和偏好仅保留在当前页面。关闭浏览器标签或刷新后，恢复初始示例。</Example>
      </>
      case 'avatar': return <>
        <div className="pref-avatar"><Avatar status={prefs.status} size={120}/><strong>{statusLabels[prefs.status]}</strong></div>
        <Group title="状态预览">
          <div className="pref-poses">{(Object.keys(statusLabels) as Agent['status'][]).map(state=>
            <button key={state} aria-pressed={prefs.status===state} onClick={()=>change({status:state})}>
              <Avatar status={state} size={36}/>{statusLabels[state]}
            </button>)}</div>
        </Group>
        <Example>选择状态查看机器人表情。聊天中的智能体会根据实际演示进度切换。</Example>
      </>
    }
  }

  function detailPage(page:Detail) {
    switch (page) {
      case 'account': return <>
        <div className="pref-group"><Row label="身份" value="演示账户"/><Row label="工作区" value={modeNames[mode]}/></div>
        <Example>此账户仅用于本地体验。退出后可以从欢迎页重新进入。</Example>
      </>
      case 'connectors': return sectionPage('connectors')
      case 'browser': return <Group>
        <Choices value={prefs.browser} options={['内置浏览器','仅预览']} choose={browser=>change({browser})}
          notes={['在对话中查看任务并接管页面。','只查看助手的操作过程。']}/>
      </Group>
      case 'awake': return <>
        <Group>
          <Choices value={prefs.awake} options={['运行期间','始终','关']} choose={awake=>change({awake})}
            notes={['智能体使用电脑时和结束后的一小段时间内，电脑和屏幕保持唤醒。','只要 Hulu 在运行，电脑就保持唤醒。屏幕仅在任务执行期间保持开启。']}/>
        </Group>
        <Example>仅演示选项。保持唤醒会增加笔记本电脑的电量消耗。</Example>
      </>
      case 'apps': return <>
        <Group title="选择要屏蔽的应用">
          {settings.apps.map(name=>
            <Toggle key={name} label={name} values={prefs.blocked} update={blocked=>change({blocked})}/>
          )}
        </Group>
        <Example>打开开关即屏蔽对应的示例应用。</Example>
      </>
      case 'folder': return <Group title="访问级别">
        <Choices options={fileRules} value={prefs.folders[folders[folder]]}
          choose={value=>change({folders:{...prefs.folders,[folders[folder]]:value}})}/>
      </Group>
      case 'web': return <Group>
        <Choices value={prefs.web} options={modeRules} choose={web=>change({web})}
          notes={['每次访问网站前先请求批准。','遇到陌生网站或可能分享信息的操作时，先请求批准。','不允许访问网站。']}/>
      </Group>
      case 'scheduled': return schedules.length ? <>
        <Group title="单独设置">
          {schedules.map(item=>{
            const rule = prefs.taskRules[item.id]
            return <Row key={item.id} label={item.title}
              note={(item.status==='enabled'?'已启用':'已暂停')+' · '+item.interval}
              value={!rule || rule==='使用默认设置'?prefs.web:rule}
              onClick={()=>{pickTask(item.id);open('task')}}/>
          })}
        </Group>
        <Example>未单独设置的任务会使用网页访问默认行为。</Example>
      </> : <Example>暂无预定任务</Example>
      case 'task': return task && <Group title="网页访问">
        <Choices options={['使用默认设置',...modeRules]} notes={['当前为「'+prefs.web+'」']}
          value={prefs.taskRules[task.id] ?? '使用默认设置'}
          choose={value=>change({taskRules:{...prefs.taskRules,[task.id]:value}})}/>
      </Group>
      case 'data': return <Group title="本地演示">
        <Row label="主题颜色" value={modeColor}/>
        <Row label="浏览器模式" value={prefs.browser}/>
        <Row label="网页访问" value={prefs.web}/>
        {schedules.map(item=><Row key={item.id} label={item.title} value={prefs.taskRules[item.id] ?? '使用默认设置'}/>)}
        <Row label="让电脑保持唤醒" value={prefs.awake}/>
        <Row label="连接器" value={prefs.connectors.join('、') || '无'}/>
        <Row label="被屏蔽的应用" value={prefs.blocked.join('、') || '无'}/>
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
      <h1>欢迎使用 Hulu</h1>
      <button onClick={login}>使用演示账户登录</button>
    </main>
  )
}
