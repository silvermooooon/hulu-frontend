import { useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'
import type { Draft } from './model'
import type { Drafts } from './conversations'
import type { ChatActions } from './controls'
import { draftUploads, isUpload } from './uploads'
import { useSession } from '../data/session'
import { Icon } from '../ui'
import { Lens } from '../glass/lens'
import { useMentions, type ComposerRoom } from '../rooms/mentions'
import { useFeatures } from '../features'

type Props = {
  threadId: string
  drafts: Drafts
  room?: ComposerRoom
  controls: ChatActions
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

export function Composer({drafts,threadId,controls,input,enterToSend,toast,room,paused,placeholder}:Props) {
  const {voiceInput,messageQuote} = useFeatures()
  const uploads = draftUploads(drafts,threadId,useSession().files)
  const {canSend,sending} = controls
  const stopping = controls.stopping()
  const showStop = !room && (controls.canStop || stopping)
  const draft = useSyncExternalStore(drafts.subscribe,()=>drafts.read(threadId))
  const change = (patch:Partial<Draft>)=>drafts.change(threadId,patch)
  const picker = useRef<HTMLInputElement>(null)
  const [voiceActive,setRecording] = useState(false)
  const recording = voiceInput && voiceActive
  const ready = !!draft.text.trim() || draft.files.length>0
  const pending = draft.files.some(isUpload)
  const showSend = sending || (ready && (canSend || !showStop))
  const sendLabel = sending?'Sending…':paused?'Resolve the approval request above first':pending?'Finish or remove pending uploads':canSend?'Send':'Sending unavailable'
  const stopLabel = stopping?'Stopping…':'Stop generating'
  const expanded = !!draft.context || draft.files.length>0 || (messageQuote && !!draft.quote)
  const describedBy = [paused && 'approval-hint',draft.context && 'draft-context'].filter(Boolean).join(' ')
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

  function attach(files: FileList) {
    uploads.attach(files)
    input.current?.focus()
  }

  function submit() {
    if (canSend && !sending && ready && !pending) {
      mentions.close()
      controls.send(draft)
    }
    input.current?.focus()
  }

  return <div className="composer-area">
    {mentions.options}
    <div className="composer" data-expanded={expanded}>
      <Lens/>
      {room && <div className="room-target" title={room.title}>To · {room.title}</div>}
      {draft.context && <div className="draft-context">
        <span id="draft-context" title={draft.context.label}>Linked to <b>{draft.context.label}</b></span>
        <button className="round" aria-label={'Remove link to '+draft.context.label}
          onClick={()=>{change({context:undefined});input.current?.focus()}}>
          <Icon name="close" size={13}/>
        </button>
      </div>}
      {messageQuote && <div className="quote-slot" inert={!draft.quote}>
        <div>
          <div className="draft-quote">
            <div>Replying to {draft.quote?.author}<span>{draft.quote?.excerpt}</span></div>
            <button className="round" aria-label="Cancel reply" onClick={()=>{change({quote:undefined});input.current?.focus()}}>
              <Icon name="close" size={16}/>
            </button>
          </div>
        </div>
      </div>}
      {!!draft.files.length && <div className="draft-files">{draft.files.map((file,i)=>
        <div className="draft-attachment" key={file.id ?? i}>
          <Icon name="file"/><span>{file.name}</span>
          {isUpload(file) && (file.progress==='failed' ? <>
            <small role="alert">Upload failed</small>
            <button aria-label={'Retry upload of '+file.name} onClick={()=>uploads.retry(file)}>Retry</button>
          </> : <small role="progressbar" aria-label={'Uploading '+file.name} aria-valuenow={file.progress}>{file.progress}%</small>)}
          <button className="round" aria-label={(isUpload(file) && file.progress!=='failed'?'Cancel upload of ':'Remove ')+file.name}
            onClick={()=>uploads.remove(file)}><Icon name="close" size={14}/></button>
        </div>)}</div>}
      <div className="input-line">
        <input type="file" ref={picker} hidden multiple disabled={paused} onChange={e=>{
          if(e.target.files?.length) attach(e.target.files)
          e.target.value=''
        }}/>
        <button className="round" disabled={paused} aria-label="Attach file" title="Attach file" onClick={()=>picker.current?.click()}><Icon name="plus" size={18}/></button>
        {room && !recording && <button className="round room-at" aria-label="Mention a member or Agent" title="Mention a member or Agent"
          aria-expanded={mentions.open} onMouseDown={e=>e.preventDefault()} onClick={mentions.open?mentions.close:mentions.insert}>@</button>}
        {recording ? <div className="voice-preview">Simulated voice input…</div> :
          <textarea aria-label="Message" placeholder={room?'Message the Room. Type @ to mention a member or Agent.':placeholder || 'Message'} rows={1} ref={input} value={draft.text}
            aria-describedby={describedBy || undefined}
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
              if (e.key==='Escape' && messageQuote && draft.quote) {
                e.stopPropagation()
                change({quote:undefined})
              }
              if(e.key==='Enter' && !e.nativeEvent.isComposing && !e.shiftKey && (enterToSend || e.metaKey || e.ctrlKey)){
                e.preventDefault()
                submit()
              }
            }}/>}
        {/* A press that started on a prior turn must not release on its successor. */}
        {showStop && <button key={controls.stopTarget} className={showSend?'round stop-response':'round primary'} title={stopLabel} aria-label={stopLabel}
          disabled={stopping} aria-busy={stopping} onClick={()=>controls.stop()}><Icon name={stopping?'clock':'stop'} size={18}/></button>}
        {showSend && <button className="round primary" disabled={sending || !canSend || pending} title={sendLabel} aria-label={sending?'Sending':'Send'}
          aria-busy={sending} onClick={submit}><Icon name={sending?'clock':'send'} size={20}/></button>}
        {!showStop && !showSend && voiceInput && <button className="round" title={recording?'Stop simulated voice input':'Voice input'} aria-label={recording?'Stop simulated voice input':'Voice input'} onClick={()=>{
            setRecording(!recording)
            if (recording) change({text:'Summarize today\'s meeting notes.'})
            else toast('Voice input demo. Microphone is off.')
          }}><Icon name={recording?'stop':'mic'} size={18}/></button>}
      </div>
    </div>
  </div>
}
