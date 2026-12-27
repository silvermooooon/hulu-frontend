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
      <h1>无法加载工作区</h1>
      <button onClick={()=>{setFailed(false);retry(attempt+1)}}>重试</button>
    </> : <p role="status">正在加载工作区…</p>}
  </main>
  return <SessionContext.Provider value={session}>
    {children}
    {actionError && <Dialog title="操作未完成" close={()=>showError(false)}>
      <p>请检查连接后重试。</p>
      <footer><button className="primary" onClick={()=>showError(false)}>知道了</button></footer>
    </Dialog>}
  </SessionContext.Provider>
}
