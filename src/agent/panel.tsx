import { useState, type ReactNode } from 'react'
import { Avatar, statusLabels, type Agent } from './avatar'
import { Icon } from '../ui'
import './panel.css'

type PanelProps = {
  agent: Agent
  changeAgent: (value: Partial<Agent>) => void
  close: () => void
  toast: (text: string) => void
}

const tabIcons = {
  任务和活动: <><path d="M8 5h13M8 12h13M8 19h13"/><path strokeWidth="2.8" d="M3 5h.1M3 12h.1M3 19h.1"/></>,
  批准记录: <><path d="m12 1.7 8.2 2v9.6c0 4.6-4.3 6.8-8.2 9-3.9-2.2-8.2-4.4-8.2-9V3.7l8.2-2Z"/><path d="m8 12 3 3 5-6.4"/></>,
  身份: <path d="M3.6 6.3a10.6 10.6 0 0 1 16.8 0M6.1 21.6C4.6 18.7 4.6 15.9 4.6 13a7.4 7.4 0 0 1 14.8 0c0 1.1.6 2.1 1.8 2.8M10.6 22.3c-1.9-2.6-2.7-5.8-2.7-9.3a4.1 4.1 0 1 1 8.2 0c0 2.2 1.1 4.4 3.3 5.8M12 13c0 3.4 1.3 6.1 4.1 8.4"/>,
  收件箱: <><rect x="1.7" y="3.7" width="20.6" height="16.6" rx="3.8"/><path d="m2.4 5.5 8 7.3c1 .9 2.2.9 3.2 0l8-7.3M2.6 18.8l6.8-6.6m5.2 0 6.8 6.6"/></>,
}
type Tab = keyof typeof tabIcons
const tabs = Object.keys(tabIcons) as Tab[]
const statuses = Object.keys(statusLabels) as Agent['status'][]

type ByDate<Row> = [date: string, entries: Row[]][]
const activity: ByDate<[title: string, detail: string, time: string]> = [
  ['今天', [
    ['点赞消息观察对话展示', '点赞消息并观察对话展示', '0:42'],
    ['查看测试文件展示效果', '读取 Muse.rtf 测试文件，查看展示效果', '0:41'],
    ['发送测试文件观察文件展示', 'Created test file for display observation', '0:40'],
  ]],
  ['昨天', [
    ['确认分享对比页给 Samuel', 'Asked whether to share comparison page with Samuel', '9:48'],
  ]],
  ['Dec 25', [
    ['创建选项列表', '创建了选项列表，可供选择', '9:19'],
  ]],
  ['Dec 24', [
    ['整理本周进度', '汇总项目动态并整理成周报草稿', '18:05'],
  ]],
]

const approvals: ByDate<[title: string, result: string, time: string, detail: string]> = [
  ['昨天', [
    ['分享对比页给 Samuel', '已批准', '9:48', '允许 Samuel 浏览「模型能力对比」页面，仅本次有效。'],
    ['将会议摘要发至项目空间', '已拒绝', '8:39', '会议摘要保留为个人草稿，未发布到项目空间。'],
  ]],
  ['Dec 25', [
    ['查看项目进度表', '已批准', '9:17', '只读访问「产品研发」空间中的本周进度表。'],
  ]],
]

// 关闭面板时保留已提交的演示状态，刷新页面后恢复。
const session = {
  paused: true,
  persona: '我是你的工作助手，帮你梳理信息、跟进任务和整理文档。回复时先给出结论，再列出关键依据。',
  memory: '默认使用中文。周报按进展、风险和下一步计划整理。',
}

export function AgentPanel({ agent, changeAgent, close, toast }: PanelProps) {
  const [tab, setTab] = useState<Tab>('任务和活动')
  return (
    <section className="agent-panel" aria-label="Agent 面板">
      <button className="ap-close" aria-label="关闭 Agent 面板" title="关闭" onClick={close}>
        <Icon name="close" size={20} />
      </button>
      <div className="ap-scroll">
        <Profile agent={agent} changeAgent={changeAgent} />
        <div className="ap-switch">
          <div className="ap-tabs" role="group" aria-label="Agent 分页">
            {tabs.map(label => (
              <button key={label} aria-label={label} title={label} aria-pressed={tab === label}
                onClick={() => setTab(label)}>
                <Glyph>{tabIcons[label]}</Glyph>
              </button>
            ))}
          </div>
        </div>
        {tab === '任务和活动' && <Tasks toast={toast} />}
        {tab === '批准记录' && <Approvals />}
        {tab === '身份' && <Identity agent={agent} changeAgent={changeAgent} toast={toast} />}
        {tab === '收件箱' && (
          <div className="ap-empty"><Glyph size={36}>{tabIcons.收件箱}</Glyph>收件箱为空</div>
        )}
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

function Profile({ agent, changeAgent }: Pick<PanelProps, 'agent' | 'changeAgent'>) {
  const [open, setOpen] = useState(false)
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
        <button className="ap-presence" title="切换 Agent 状态" aria-label="切换 Agent 状态"
          aria-expanded={open} onClick={event => {
            event.currentTarget.focus()
            setOpen(!open)
          }}>
          <span className="ap-avatar"><Avatar status={agent.status} size={128} /></span>
          <span className="ap-edit"><Icon name="edit" size={16} /></span>
        </button>
        {open && (
          <div className="ap-options" onMouseDown={event => event.preventDefault()}>
            <div>演示状态</div>
            {statuses.map(status => (
              <button key={status} aria-pressed={agent.status === status} onClick={() => {
                setOpen(false)
                changeAgent({ status })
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

function Tasks({ toast }: Pick<PanelProps, 'toast'>) {
  const [all, setAll] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [paused, setPaused] = useState(session.paused)
  const task = (
    <>
      <button className="ap-row ap-task" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        <span className="ap-clock" />
        <span><strong>Grok Bot Opus 5.5 上线监控</strong>{paused ? '已暂停' : '每天 9:00'}</span>
      </button>
      {expanded && (
        <div className="ap-schedule">
          每天 9:00 检查一次版本更新
          <button className="ap-change" onClick={() => {
            session.paused = !paused
            setPaused(!paused)
            toast(paused ? '任务已恢复（演示）' : '任务已暂停（演示）')
          }}>{paused ? '恢复任务' : '暂停任务'}</button>
        </div>
      )}
    </>
  )
  if (all) {
    return (
      <>
        <button className="ap-back" onClick={() => { setAll(false); setExpanded(false); }}>
          <Icon name="back" size={16} /> 所有预定任务
        </button>
        {task}
      </>
    )
  }
  return (
    <>
      <Group title="1 项预定任务">
        {task}
        <button className="ap-all" onClick={() => { setAll(true); setExpanded(true); }}>查看所有预定任务</button>
      </Group>
      {activity.map(([date, entries]) => (
        <Group key={date} title={date}>
          {entries.map(([title, detail, time]) => (
            <div key={title} className="ap-row">
              <span className="ap-mark">
                <Glyph size={20}><circle cx="12" cy="12" r="9"/><path d="m7.7 12.5 3.2 3.5 5.4-7.5"/></Glyph>
              </span>
              <div><strong>{title}</strong><div>{detail}</div><time>{time}</time></div>
            </div>
          ))}
        </Group>
      ))}
    </>
  )
}

function Approvals() {
  return approvals.map(([date, entries]) => (
    <Group key={date} title={date}>
      {entries.map(([title, result, time, detail]) => (
        <details className="ap-approval" key={title}>
          <summary className="ap-row">
            <span className="ap-mark"><Glyph size={19}>{tabIcons.批准记录}</Glyph></span>
            <span><strong>{title}</strong>{result} · {time}</span>
            <Icon name="chevronDown" size={16} />
          </summary>
          <p>{detail}</p>
        </details>
      ))}
    </Group>
  ))
}

function Identity({ agent, changeAgent, toast }: Omit<PanelProps, 'close'>) {
  const initial = { name: agent.name, persona: session.persona, memory: session.memory }
  const [draft, setDraft] = useState(initial)
  const dirty = draft.name !== initial.name || draft.persona !== initial.persona || draft.memory !== initial.memory
  return (
    <form className="ap-identity" onReset={() => setDraft(initial)}
      onSubmit={event => {
        event.preventDefault()
        session.persona = draft.persona
        session.memory = draft.memory
        const name = draft.name.trim()
        changeAgent({ name })
        setDraft({ ...draft, name })
        toast('已保存身份')
      }}>
      <label>名称
        <input maxLength={18} required value={draft.name}
          onChange={event => setDraft({ ...draft, name: event.target.value })} />
      </label>
      <label>人设
        <textarea rows={4} value={draft.persona}
          onChange={event => setDraft({ ...draft, persona: event.target.value })} />
      </label>
      <label>记忆
        <textarea rows={3} value={draft.memory}
          onChange={event => setDraft({ ...draft, memory: event.target.value })} />
      </label>
      <div>
        <button type="reset">取消</button>
        <button type="submit" disabled={!dirty || !draft.name.trim()}>保存</button>
      </div>
    </form>
  )
}
