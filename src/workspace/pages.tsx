import { useState } from 'react'
import { Avatar } from '../agent/avatar'
import { Icon } from '../ui'
import './pages.css'
import { WorkPage, type useWork } from '../work/work'

export type Page = 'feed' | 'ideas' | 'goals' | 'spaces'

const titles = { feed: '动态', ideas: '点子', goals: '目标', spaces: '空间' }

export function WorkspacePage({ page, openMain, work }: { page: Page; openMain: () => void; work: ReturnType<typeof useWork> }) {
  const [entries, setEntries] = useState(initialEntries)
  const notebook = (page==='ideas' || page==='goals') && <Notebook page={page} entries={entries[page]}
    update={items => setEntries({ ...entries, [page]: items })} />
  if (page==='goals') return <WorkPage work={work} goals={notebook}/>
  return (
    <section className="workspace-page" key={page} aria-label={titles[page]}>
      <div className="wp-content">
        <h1>{titles[page]}</h1>
        {page === 'feed' && <Feed openMain={openMain} />}
        {page === 'spaces' && <Spaces />}
        {notebook}
      </div>
    </section>
  )
}

const posts = [
  { author: '林清', area: '产品研发', date: '昨天 16:20', color: '#e4eae4',
    text: '本周的可用性访谈已整理好。三位同事都提到，希望直接从消息回到文件里被引用的那一段。',
    detail: '下周的原型会保留文件的阅读位置。点击引用时，先展开右侧文件，再标出原文，方便大家对照上下文。' },
  { author: 'Samuel', area: '模型评估', date: '昨天 10:16', color: '#ede4d9',
    text: '给模型对比表补上了长文档摘要的样例。周一评审时，想和大家一起看一下数字和日期有没有遗漏。' },
  { author: '陈竹', area: '设计协作', date: '12 月 25 日', color: '#e4e8f2',
    text: '消息里的文件预览已更新。长标题会保留文件类型，图片和文档的操作也统一到右上角了。',
    detail: '另外加了窄窗口样例。大家在笔记本上打开聊天和文档分栏时，可以一起看看工具栏的间距。' },
]

function Feed({ openMain }: { openMain: () => void }) {
  return (
    <div className="wp-feed">
      <article>
        <Avatar status="idle" size={40} />
        <div>
          <header><strong>Hulu</strong>主聊天<time>今天 0:40</time></header>
          <p>测试文件来了，看看展示效果如何。</p>
          <button type="button" className="wp-file" onClick={openMain} title="在主聊天中查看">
            <Icon name="file" size={23} />
            <span>测试文件<small>Markdown</small></span>
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </article>
      {posts.map(post => (
        <article key={post.author}>
          <div className="wp-initial" style={{ background: post.color }}>{post.author[0]}</div>
          <div>
            <header><strong>{post.author}</strong>{post.area}<time>{post.date}</time></header>
            <p>{post.text}</p>
            {post.detail && <details>
              <summary aria-label="展开或收起全文"><Icon name="chevronDown" size={15} /></summary>
              <p>{post.detail}</p>
            </details>}
          </div>
        </article>
      ))}
    </div>
  )
}

type Entry = { title: string; note: string; marked: boolean }

const initialEntries = {
  ideas: [
    { title: '让每次会议都有一份会前速读', note: '把上次的决定、待确认的问题和最新资料汇成一页。', marked: true },
    { title: '在旁聊里试写，再带回主聊天', note: '选中一段讨论开个旁聊，只把定稿放回原来的对话。', marked: false },
    { title: '给文件加一个「从上次读到的地方继续」', note: '重新打开长文档时，回到上次停留的标题。', marked: false },
  ],
  goals: [
    { title: '完成第一轮协作体验访谈', note: '本周五前 · 已访谈 3 位同事，还有 2 位待约', marked: false },
    { title: '选定长文档摘要的评估样本', note: '下周一前 · 和 Samuel 一起评审', marked: false },
    { title: '整理产品组本周进展', note: '周报草稿已整理', marked: true },
  ],
}

function Filters({ choices, active, onChange }: {
  choices: string[]; active: string; onChange: (value: string) => void
}) {
  return (
    <div className="wp-filters" role="group" aria-label="分类筛选">
      {choices.map(name => (
        <button key={name} aria-pressed={active === name} onClick={() => onChange(name)}>{name}</button>
      ))}
    </div>
  )
}

function Notebook({ page, entries, update }: {
  page: 'ideas' | 'goals'; entries: Entry[]; update: (items: Entry[]) => void
}) {
  const [filter, setFilter] = useState('全部')
  const [draft, setDraft] = useState<string | null>(null)
  const goals = page === 'goals'
  const addLabel = goals ? '添加目标' : '记下点子'
  const title = draft?.trim()
  const visible = entries.filter(entry => {
    if (filter === '全部') return true
    return filter === '进行中' ? !entry.marked : entry.marked
  })
  return (
    <>
      <div className="wp-actions">
        <Filters choices={goals ? ['全部', '进行中', '已完成'] : ['全部', '已收藏']}
          active={filter} onChange={setFilter} />
        {draft === null && <button className="wp-add" onClick={() => setDraft('')}>
          <Icon name="plus" size={16} />{addLabel}
        </button>}
      </div>
      {draft !== null && (
        <form className="wp-form" onSubmit={event => {
          event.preventDefault()
          if (!title) return
          update([{ title, note: '', marked: false }, ...entries])
          setFilter('全部')
          setDraft(null)
        }}>
          <input autoFocus aria-label={addLabel} value={draft} placeholder={goals ? '想达成什么目标？' : '记下刚刚想到的事'}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => { if (event.key === 'Escape') setDraft(null) }} />
          <button type="button" aria-label="取消" onClick={() => setDraft(null)}><Icon name="close" size={18} /></button>
          <button type="submit" aria-label="保存" disabled={!title}><Icon name="check" size={18} /></button>
        </form>
      )}
      <div className={goals ? 'wp-goals' : 'wp-ideas'}>
        {visible.map((item, index) => (
          <button key={index} className="wp-entry" aria-pressed={item.marked}
            title={goals ? (item.marked ? '恢复进行中' : '标为完成') : (item.marked ? '取消收藏' : '收藏')}
            onClick={() => update(entries.map(entry => entry === item ? { ...entry, marked: !item.marked } : entry))}>
            <span className="wp-mark">{goals ? item.marked && <Icon name="check" size={15} /> : <Icon name="star" size={19} />}</span>
            <span><strong>{item.title}</strong>{item.note && <small>{item.note}</small>}</span>
          </button>
        ))}
        {!visible.length && <p className="wp-empty">暂无{filter}的{titles[page]}</p>}
      </div>
    </>
  )
}

const spaces = [
  { name: '产品研发', group: '团队', color: '#91a9bf', date: '昨天', docs: [
    ['本周项目进度', '林清', '主聊天和文件预览已进入内部体验。下周集中整理访谈记录，确认引用跳转的优先级。'],
    ['访谈提纲', '陈竹', '从最近一次查阅文件的经历开始，记录同事如何找回对话、查看原文和回复。'],
  ] },
  { name: '模型评估', group: '项目', color: '#9bb4a4', date: '昨天', docs: [
    ['模型能力对比', 'Samuel', '对比三类任务，包括多轮问答、长文档摘要和表格信息提取。下一轮补充数字与日期的准确性评估。'],
    ['长文档样本清单', '林清', '首批选取产品周报、会议纪要和项目复盘各两份，周一一起评审。'],
  ] },
  { name: '设计协作', group: '团队', color: '#b0a7c7', date: '12 月 25 日', docs: [
    ['文件卡片规范', '陈竹', '文件名最多展示两行，类型独占一行。Markdown 预览保留标题、列表和代码格式。'],
    ['窄窗口体验走查', '陈竹', '重点检查输入框、工具栏和引用内容能否完整显示，关闭文件后应恢复聊天位置。'],
  ] },
  { name: '新同事入职指南', group: '项目', color: '#d3ae84', date: '12 月 24 日', docs: [
    ['第一周清单', '林清', '先阅读团队手册，和搭档约一次短聊，再挑选一项可以独立完成的小任务。'],
    ['团队协作时间', 'Samuel', '周一上午确认本周计划，周五下午轮流分享进展。异步讨论请附上相关文档。'],
  ] },
]

function Spaces() {
  const [filter, setFilter] = useState('全部')
  const [selected, select] = useState<typeof spaces[number]>()
  if (selected) return (
    <div className="wp-docs">
      <button className="wp-return" onClick={() => select(undefined)}><Icon name="back" size={16} />返回空间列表</button>
      <h2><span className="wp-folder" style={{ color: selected.color }} />{selected.name}</h2>
      {selected.docs.map(([title, author, body]) => (
        <details key={title}>
          <summary><Icon name="file" size={20} />{title}<small>{author}</small><Icon name="chevronDown" size={16} /></summary>
          <p>{body}</p>
        </details>
      ))}
    </div>
  )
  return (
    <>
      <Filters choices={['全部', '团队', '项目']} active={filter} onChange={setFilter} />
      <div className="wp-spaces">
        {spaces.filter(space => filter === '全部' || space.group === filter).map(space => (
          <button key={space.name} onClick={() => select(space)}>
            <span className="wp-folder" style={{ color: space.color }} />
            <strong>{space.name}</strong>
            <small>{space.group} · {space.date}更新</small>
          </button>
        ))}
      </div>
    </>
  )
}
