import { useEffect, useState, type ReactNode } from 'react'
import { Dialog } from '../ui'
import type { OpenSession } from './client'
import { SessionContext, type Session } from './session'

export function SessionProvider({open,children}:{open:OpenSession;children:ReactNode}) {
  const [session,setSession] = useState<Session>()
  const [failed,setFailed] = useState(false)
  const [attempt,retry] = useState(0)
  const [actionError,showError] = useState(false)

  useEffect(()=>{
    const controller = new AbortController()
    const {signal} = controller
    function run<T>(request:Promise<T>, onSuccess?:(value:T)=>void) {
      request.then(value=>{
        if (!signal.aborted) onSuccess?.(value)
      },()=>{
        if (!signal.aborted) showError(true)
      })
    }
    open(signal).then(client=>{
      if (!signal.aborted) setSession({...client,run})
    },()=>{
      if (!signal.aborted) setFailed(true)
    })
    return ()=>controller.abort()
  },[open,attempt])

  if (!session) return <main className="hulu-login">
    {failed ? <>
      <h1>Could not load the workspace</h1>
      <button onClick={()=>{setFailed(false);retry(attempt+1)}}>Retry</button>
    </> : <p role="status">Loading workspace…</p>}
  </main>
  return <SessionContext.Provider value={session}>
    {children}
    {actionError && <Dialog title="Action not completed" close={()=>showError(false)}>
      <p>Check your connection and try again.</p>
      <footer><button className="primary" onClick={()=>showError(false)}>Got it</button></footer>
    </Dialog>}
  </SessionContext.Provider>
}
