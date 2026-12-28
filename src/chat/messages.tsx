import { memo, useState, type ReactNode, type RefObject } from 'react'
import { messageFiles, messageStamp, messageTitle, type Message, type Quote } from './model'
import type { ChatActions } from './controls'
import { useReactionExit } from './motion'
import { useFeatures } from '../features'
import { copyText, Dialog, Icon, Popover } from '../ui'
import { FileCard } from '../files/files'
import { fileAccess } from '../files/model'
import { BrowserCard } from '../browser/card'
import { Markdown } from '../files/markdown'
import { Face } from '../rooms/identity'
import { speaker, type Directory } from '../rooms/model'
import { resultLabel, type WorkItem } from '../work/model'
import '../work/message.css'

export type MessageActions = {
  locate: (id:string)=>void
  reply: (quote: Quote)=>void
  react: (id:string,reaction?:string)=>void
  remove: (id:string)=>void
  openDetail: (id:string,isBrowser?:boolean,fileId?:string)=>void
  onWork: (message:Message,item?:WorkItem,author?:string)=>void
  toast: (text:string)=>void
}

type MessageProps = {
  badgeRef: (badge:HTMLElement|null)=>void
  dock: RefObject<HTMLElement|null>
  actions: MessageActions
  commands?: ChatActions['commands']
  message: Message
  item?: WorkItem
  question?: ReactNode
  directory: Directory
  agentName: string
  joinedTop: boolean
  joinedBottom: boolean
}

const itemLabels = {task:'My work',approval:'Approvals',decision:'Decisions'}
const deliveryLabels = {
  sending:'Sending…', saved:'Saved', queued:'Queued', processing:'Processing…',
  completed:'Completed', stopped:'Stopped', failed:'Delivery failed',
}

export const MessageRow = memo(function MessageRow({message, badgeRef, dock, directory, agentName, joinedTop, joinedBottom, actions, commands, item, question}:MessageProps) {
  const features = useFeatures()
  const [menu,setMenu] = useState<{kind:'emojis'|'more'; anchor:HTMLElement}>()
  const [share,setShare] = useState(false)
  const mine = message.role === 'user'
  const canReact = !mine && features.messageReaction
  const reactionLabel = mine?'Agent reaction':'Your reaction'
  const {id,reaction,quote,delivery} = message
  const status = message.deliveryLabel ?? (delivery && deliveryLabels[delivery])
  const files = messageFiles(message)
  const {last,exit} = useReactionExit(reaction)
  const {reply,react,remove,openDetail,toast} = actions
  const sender = message.senderId ? speaker(directory,message.senderId,agentName) : undefined
  const author = sender?.name ?? (mine?'You':agentName)
  const excerpt = messageTitle(message)
  const content = !message.text && files.length===1 ? files[0].text ?? excerpt : excerpt
  function onWork() {
    actions.onWork(message,item,sender?.name)
  }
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
        {quote && <button className="quote-link" onClick={()=>actions.locate(quote.id)}>
          <b>{quote.author}</b><span>{quote.excerpt}</span>
        </button>}
        {question || (message.browser ? <BrowserCard session={message.browser} agentName={agentName} open={()=>openDetail(id,true)}/> :
          (message.text || !files.length) && <div className="bubble"><Markdown text={excerpt}/></div>)}
        {files.map(file=><button className="file-bubble" key={file.id ?? file.name} data-transition-replay="revealed"
          aria-label={'Open '+file.name} onClick={()=>openDetail(id,false,message.files ? file.id : undefined)}>
          <FileCard file={file} preview={!mine && !sender}/>
        </button>)}
        {status && delivery!=='saved' && delivery!=='completed' &&
          <small className="message-delivery" data-status={delivery} role="status">{status}</small>}
        {item && !item.fromCard && <button className="item-link" onClick={onWork} title={item.title}
          data-done={!!item.result} data-rejected={item.result?.kind==='deny'}>
          <Icon name={item.result?.kind==='deny'?'close':item.result?'check':item.kind==='task'?'goals':'clock'} size={14}/>
          <span>{resultLabel(item) || itemLabels[item.kind]}</span><Icon name="chevronRight" size={12}/>
        </button>}
        {reaction && (canReact
          ? <button key={reaction} ref={badgeRef} className="reaction-badge" title="Remove reaction" aria-label={'Remove '+reaction+' reaction'} onClick={()=>react(id)}>{reaction}</button>
          : <span key={reaction} ref={badgeRef} className="reaction-badge" title={reactionLabel} aria-label={reactionLabel+' '+reaction}>{reaction}</span>)}
        {!reaction && last && <span className="reaction-badge" ref={exit} aria-hidden="true" inert>{last}</span>}
        <div className="message-tools">
          <div className="message-actions">
            {canReact && <button className="round" title="Add a reaction" aria-label="Add a reaction"
              onClick={e=>toggle('emojis',e.currentTarget)}><Icon name="reaction" size={17}/></button>}
            {features.messageQuote && <button className="round" title="Reply" aria-label="Reply" onClick={respond}><Icon name="reply" size={17}/></button>}
            <button className="round" title="More options" aria-label="More options"
              onClick={e=>toggle('more',e.currentTarget)}><Icon name="more" size={17}/></button>
          </div>
        </div>
      </div>
    </div>
    {menu && (menu.kind==='more' || canReact) && <Popover className={menu.kind==='emojis'?'emoji-only':''} anchor={menu.anchor} bottomBoundary={dock} close={()=>setMenu(undefined)}>
      <div className="message-menu">
        {menu.kind==='more' && (message.day || message.time || status) && <div className="menu-stamp">
          {[messageStamp(message),status].filter(Boolean).join(' · ')}
        </div>}
        {canReact && <Reactions current={reaction} select={emoji=>{setMenu(undefined);react(id,emoji===reaction?undefined:emoji)}}/>}
        {menu.kind==='more' && <div onClick={()=>setMenu(undefined)}>
          {commands && message.actions?.map(action=><button key={action.id}
            disabled={action.disabled || commands.pending(id)} onClick={()=>commands.execute(id,action.id)}>
            <Icon name="action" size={17}/>{action.label}
          </button>)}
          {features.messageQuote && <button onClick={respond}><Icon name="reply" size={17}/>Reply</button>}
          {(item || features.messageAddToWork) && <button onClick={onWork}><Icon name="goals" size={17}/>{item?'View item':'Add to My work'}</button>}
          <button onClick={()=>copyText(content,toast)}><Icon name="copy" size={17}/>Copy</button>
          {mine && features.messageDelete && files.every(file=>fileAccess(file).delete) &&
            <button className="danger" onClick={()=>remove(id)}><Icon name="trash" size={17}/>Delete</button>}
          {!mine && features.messageShare && <button onClick={()=>setShare(true)}><Icon name="share" size={17}/>Share content</button>}
        </div>}
      </div>
    </Popover>}
    {share && features.messageShare && <Dialog title="Share content" close={()=>setShare(false)} className="share-dialog">
      <p className="share-note">Local preview. Only visible on this page.</p>
      <Markdown text={content}/>
      <footer><button className="primary" onClick={()=>{copyText(content,toast);setShare(false)}}>Copy content</button></footer>
    </Dialog>}
  </>
})

const favorites = ['👍','❤️','😂','😮','😢','🙏']
const emojis = ['👏','👌','🎉','🔥','💡','👀','🚀','✅','🙌','🤝','💪','✌️','🤔','🫡','😅','😊','🥳','🤩','😍','👎','💯','⭐️','🌹','☕️','👋','🫶','🥹','😆']
function Reactions({current,select}:{current?:string;select:(emoji:string)=>void}) {
  const [more,setMore] = useState(false)
  const label = more?'Fewer reactions':'More reactions'
  function option(emoji:string) {
    return <button key={emoji} aria-pressed={current===emoji} onClick={()=>select(emoji)}>{emoji}</button>
  }
  return <div className="emoji-picker">
    <div className="emoji-list">
      {favorites.map(option)}
      <button title={label} aria-label={label} aria-expanded={more} onClick={()=>setMore(!more)}>
        <Icon name="plus" size={18}/>
      </button>
    </div>
    <div className="emoji-extra" inert={!more}>
      <div><div className="emoji-list">{emojis.map(option)}</div></div>
    </div>
  </div>
}
