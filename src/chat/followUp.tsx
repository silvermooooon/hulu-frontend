import { useState } from 'react'
import { Dialog } from '../ui'
import type { Drafts } from './conversations'
import type { DraftContext } from './model'

type FollowUp = {text:string; context?:DraftContext}

export function useFollowUp(drafts:Drafts,threadId:string,showChat:()=>void) {
  const [pending,setPending] = useState<FollowUp & {previous?:DraftContext}>()

  function apply({text,context}:FollowUp) {
    // An upload may have finished or a previous send may have cleared the draft during confirmation.
    const draft = drafts.read(threadId)
    drafts.change(threadId,{text:[draft.text,text].filter(Boolean).join('\n\n'),context})
    setPending(undefined)
    showChat()
  }

  function followUp(text:string,context?:DraftContext) {
    const draft = drafts.read(threadId)
    const previous = draft.context
    const switching = previous?.id!==context?.id || previous?.kind!==context?.kind
    if (switching && (previous || draft.text || draft.files.length || draft.quote)) {
      setPending({text,context,previous})
    } else apply({text,context})
  }

  const cancel = ()=>setPending(undefined)
  const confirmation = pending && <Dialog title="Update your draft?" className="draft-confirm" close={cancel}>
    <p>{pending.previous ? <>Your draft is linked to “{pending.previous.label}”. </> : 'You have an unsent draft in the main chat. '}
      {pending.context ? <>Link it to “{pending.context.label}”?</> : 'Remove the link and add the follow-up?'}</p>
    <footer>
      <button onClick={cancel}>Cancel</button>
      <button className="primary" onClick={()=>apply(pending)}>{pending.context?'Link draft':'Remove link'}</button>
    </footer>
  </Dialog>
  return {followUp,confirmation}
}
