import { useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import type { Draft } from './model'
import type { Drafts } from './conversations'
import { Icon } from '../ui'
import type { ChatFile } from '../files/model'
import { Lens } from '../glass/lens'
import { useMentions, type ComposerRoom } from '../rooms/mentions'

type Props = {
  threadId: string
  drafts: Drafts
  room?: ComposerRoom
  send: (draft:Draft)=>void
  stop: ()=>void
  busy: boolean
  paused: boolean
  placeholder?: string
  enterToSend: boolean
  input: RefObject<HTMLTextAreaElement|null>
  toast: (text:string)=>void
}

function fitDraft(el:HTMLTextAreaElement) {
  // Hold the input row while measuring. Otherwise the temporary collapse clamps the chat's scrollTop.
  const row = el.parentElement!
  if (el.style.height && el.style.height!=='22px') row.style.height = row.offsetHeight+'px'
  el.style.height = '22px'
  el.style.height = el.scrollHeight+'px'
  row.style.height = ''
}

export async function readFiles(files: File[]) {
  return Promise.all(files.map(async (blob):Promise<ChatFile>=>{
    const readable = blob.type.startsWith('text/') || /\.(md|markdown|txt|csv|rtf|json|xml|log|ts|py|js|yml|css|html)$/i.test(blob.name)
    return {name:blob.name, blob, text:readable?await blob.text():undefined}
  }))
}

export function Composer({drafts,threadId,send,stop,busy,input,enterToSend,toast,room,paused,placeholder}:Props) {
  const draft = useSyncExternalStore(drafts.subscribe,()=>drafts.read(threadId))
  const change = (patch:Partial<Draft>)=>drafts.change(threadId,patch)
  const picker = useRef<HTMLInputElement>(null)
  const [recording,setRecording] = useState(false)
  const ready = !!draft.text.trim() || draft.files.length>0
  const expanded = draft.files.length>0 || !!draft.quote
  const mentions = useMentions(room,input,draft.text,change)
  useLayoutEffect(()=>{
    const el = input.current
    if (el && !('fieldSizing' in el.style)) fitDraft(el)
  },[draft.text,input])
  useLayoutEffect(()=>{
    const el = input.current
    if (!el || 'fieldSizing' in el.style) return
    let width = 0
    const observer = new ResizeObserver(([entry])=>{
      if (width === entry.contentRect.width) return
      width = entry.contentRect.width
      fitDraft(el)
    })
    observer.observe(el)
    return ()=>observer.disconnect()
  },[input,recording])

  async function attach(files: FileList) {
    const incoming = await readFiles(Array.from(files))
    change({files:[...draft.files,...incoming]})
    input.current?.focus()
  }

  function submit() {
    if (!busy && !paused && ready) {
      mentions.close()
      send(draft)
    }
    input.current?.focus()
  }

  return <div className="composer-area">
    {mentions.options}
    <div className="composer" data-expanded={expanded}>
      <Lens/>
      {room && <div className="room-target" title={room.title}>发至 · {room.title}</div>}
      <div className="quote-slot" inert={!draft.quote}>
        <div>
          <div className="draft-quote">
            <div>回复 {draft.quote?.author}<span>{draft.quote?.excerpt}</span></div>
            <button className="round" aria-label="取消回复" onClick={()=>{change({quote:undefined});input.current?.focus()}}>
              <Icon name="close" size={16}/>
            </button>
          </div>
        </div>
      </div>
      {!!draft.files.length && <div className="draft-files">{draft.files.map((file,i)=>
        <div className="draft-attachment" key={i}>
          <Icon name="file"/><span>{file.name}</span>
          <button className="round" aria-label={'移除 '+file.name}
            onClick={()=>change({files:draft.files.filter((_,j)=>j!==i)})}><Icon name="close" size={14}/></button>
        </div>)}</div>}
      <div className="input-line">
        <input type="file" ref={picker} hidden multiple disabled={paused} onChange={e=>{
          if(e.target.files?.length) attach(e.target.files)
          e.target.value=''
        }}/>
        <button className="round" disabled={paused} aria-label="附加文件" title="附加文件" onClick={()=>picker.current?.click()}><Icon name="plus" size={18}/></button>
        {room && !recording && <button className="round room-at" aria-label="提及成员或 Agent" title="提及成员或 Agent"
          aria-expanded={mentions.open} onMouseDown={e=>e.preventDefault()} onClick={mentions.open?mentions.close:mentions.insert}>@</button>}
        {recording ? <div className="voice-preview">模拟语音输入中…</div> :
          <textarea aria-label="消息" placeholder={room?'发消息，@ 提及成员或 Agent':placeholder || '消息'} rows={1} ref={input} value={draft.text}
            aria-describedby={paused?'approval-hint':undefined}
            aria-controls={mentions.open?'room-mentions':undefined}
            aria-activedescendant={mentions.selected && 'mention-'+mentions.selected.id}
            onBlur={mentions.close}
            onSelect={e=>{if(mentions.open) mentions.detect(e.currentTarget.value,e.currentTarget.selectionStart)}}
            onChange={e=>{
              change({text:e.target.value})
              if(room) mentions.detect(e.target.value,e.target.selectionStart)
            }}
            onPaste={e=>{
              if(e.clipboardData.files.length) {
                e.preventDefault()
                if (!paused) attach(e.clipboardData.files)
              }
            }}
            onKeyDown={e=>{
              if (mentions.keyDown(e)) return
              if (e.key==='Escape' && draft.quote) {
                e.stopPropagation()
                change({quote:undefined})
              }
              if(e.key==='Enter' && !e.nativeEvent.isComposing && !e.shiftKey && (enterToSend || e.metaKey || e.ctrlKey)){
                e.preventDefault()
                submit()
              }
            }}/>}
        {busy ? <button className="round primary" title="停止生成" aria-label="停止生成" onClick={stop}><Icon name="stop" size={18}/></button>
          : ready ? <button className="round primary" disabled={paused} title={paused?'请先处理上方的批准请求':'发送'} aria-label="发送" onClick={submit}><Icon key="send" name="send" size={20}/></button>
          : <button className="round" title={recording?'结束模拟语音':'语音输入'} aria-label={recording?'结束模拟语音':'语音输入'} onClick={()=>{
            setRecording(!recording)
            if (recording) change({text:'帮我整理一下今天的会议记录。'})
            else toast('语音演示，未开启麦克风')
          }}><Icon name={recording?'stop':'mic'} size={18}/></button>}
      </div>
    </div>
  </div>
}
