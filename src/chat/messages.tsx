import { useState, type ReactNode } from 'react'
import { messageTitle, type Message, type Quote } from './model'
import { copyText, Dialog, Icon, Popover } from '../ui'
import { FileCard } from '../files/files'
import { BrowserCard } from '../browser/card'
import { Markdown } from '../files/markdown'
import { Face } from '../rooms/identity'
import type { Speaker } from '../rooms/model'
import { resultLabel, type WorkItem } from '../work/model'
import '../work/message.css'

type MessageActions = {
  reply: (quote: Quote)=>void
  react: (reaction?: string)=>void
  remove: ()=>void
  openDetail: ()=>void
  toast: (text:string)=>void
}

type MessageProps = MessageActions & {
  message: Message
  item?: WorkItem
  question?: ReactNode
  onWork: ()=>void
  author: string
  sender?: Speaker
  joinedTop: boolean
  joinedBottom: boolean
}

const itemLabels = {task:'我的待办',approval:'待我审批',decision:'待我决策'}

export function MessageRow({message, author, sender, joinedTop, joinedBottom, reply, react, remove, openDetail, toast, item, onWork,question}:MessageProps) {
  const [menu,setMenu] = useState<{kind:'emojis'|'more'; anchor:HTMLElement}>()
  const [share,setShare] = useState(false)
  const mine = message.role === 'user'
  const {id,file,reaction,quote} = message
  const excerpt = messageTitle(message)
  function respond() {
    setMenu(undefined)
    reply({id,author,excerpt})
  }

  function toggle(kind:'emojis'|'more', anchor:HTMLElement) {
    setMenu(menu?.kind===kind ? undefined : {kind,anchor})
  }

  return <>
    {message.divider && <time className="divider">{message.divider}</time>}
    <div id={'message-'+id} className={mine?'row user':'row agent'} data-joined={joinedTop} data-next={joinedBottom}
      data-reacted={!!reaction} data-open={!!menu} data-ai={sender?.ai}>
      {sender && !mine && <Face person={sender}/>}
      <div className="message">
        {sender && !mine && !joinedTop && <div className="room-author">
          {author}{sender.ai && <span className="room-ai">AI</span>}
        </div>}
        {quote && <button className="quote-link" onClick={()=>reveal(quote.id,toast)}>
          <b>{quote.author}</b><span>{quote.excerpt}</span>
        </button>}
        {question || (message.browser ? <BrowserCard session={message.browser} open={openDetail}/> :
        file ? <button className="file-bubble" aria-label={'打开 '+file.name} onClick={openDetail}>
          <FileCard file={file} preview={!mine && !sender}/>
        </button> : <div className="bubble"><Markdown text={excerpt}/></div>)}
        {item && !item.fromCard && <button className="item-link" onClick={onWork} title={item.title}
          data-done={!!item.result} data-rejected={item.result?.kind==='deny'}>
          <Icon name={item.result?.kind==='deny'?'close':item.result?'check':item.kind==='task'?'goals':'clock'} size={14}/>
          <span>{resultLabel(item) || itemLabels[item.kind]}</span><Icon name="chevronRight" size={12}/>
        </button>}
        {reaction && (mine
          ? <span className="reaction-badge" title="助手的心情" aria-label={'助手心情 '+reaction}>{reaction}</span>
          : <button className="reaction-badge" title="移除心情" aria-label={'移除'+reaction+'心情'} onClick={()=>react()}>{reaction}</button>)}
        <div className="message-actions">
          {!mine && <button className="round" title="留下心情" aria-label="留下心情"
            onClick={e=>toggle('emojis',e.currentTarget)}><Icon name="reaction" size={17}/></button>}
          <button className="round" title="回复" aria-label="回复" onClick={respond}><Icon name="reply" size={17}/></button>
          <button className="round" title="更多选项" aria-label="更多选项"
            onClick={e=>toggle('more',e.currentTarget)}><Icon name="more" size={17}/></button>
        </div>
      </div>
    </div>
    {menu && <Popover className={menu.kind==='emojis'?'emoji-only':''} anchor={menu.anchor} close={()=>setMenu(undefined)}>
      {menu.kind==='more' && <div className="menu-stamp">{message.day ?? '今天'} {message.time}</div>}
      {!mine && <Reactions current={reaction} select={emoji=>{setMenu(undefined);react(emoji===reaction?undefined:emoji)}}/>}
      {menu.kind==='more' && <div onClick={()=>setMenu(undefined)}>
        <button onClick={respond}><Icon name="reply" size={17}/>回复</button>
        <button onClick={onWork}><Icon name="goals" size={17}/>{item?'查看事项':'加入我的待办'}</button>
        <button onClick={()=>copyText(file?.text??excerpt,toast)}><Icon name="copy" size={17}/>复制</button>
        {mine ? <button className="danger" onClick={remove}><Icon name="trash" size={17}/>删除</button>
          : <button onClick={()=>setShare(true)}><Icon name="share" size={17}/>共享页面</button>}
      </div>}
    </Popover>}
    {share && <Dialog title="共享页面" close={()=>setShare(false)} className="share-dialog">
      <p className="share-note">本地预览，仅在当前页面可见</p>
      <Markdown text={file?.text??excerpt}/>
      <footer><button className="primary" onClick={()=>{copyText(file?.text??excerpt,toast);setShare(false)}}>复制内容</button></footer>
    </Dialog>}
  </>
}

const favorites = ['👍','❤️','😂','😮','😢','🙏']
const emojis = ['👏','👌','🎉','🔥','💡','👀','🚀','✅','🙌','🤝','💪','✌️','🤔','🫡','😅','😊','🥳','🤩','😍','👎','💯','⭐️','🌹','☕️']
function Reactions({current,select}:{current?:string;select:(emoji:string)=>void}) {
  const [more,setMore] = useState(false)
  return <div className="emoji-list">
    {(more?favorites.concat(emojis):favorites).map(emoji=><button key={emoji} aria-pressed={current===emoji}
      onClick={()=>select(emoji)}>{emoji}</button>)}
    {!more && <button title="更多心情" aria-label="更多心情" onClick={()=>setMore(true)}><Icon name="plus" size={18}/></button>}
  </div>
}

export function reveal(id:string, toast:(text:string)=>void) {
  const row = document.getElementById('message-'+id)
  if (!row) return toast('原消息已删除')
  row.scrollIntoView({block:'center'})
  row.animate([{opacity:0.35},{opacity:1}],{duration:600})
}
