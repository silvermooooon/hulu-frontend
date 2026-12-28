import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Avatar } from '../agent/avatar'
import { HuluRoot } from '../root'
import { RecentWork, TrackingDetail } from '../work/tracking'
import { openExample } from './session'

function Login({login}:{login:()=>void}) {
  return <main className="hulu-login">
    <Avatar status="idle" size={96}/>
    <h1>Your personal workspace</h1>
    <button onClick={login}>Open sample workspace</button>
  </main>
}

const retry = new URLSearchParams(location.search).get('retry')==='1'
const open = (signal:AbortSignal)=>openExample(signal,retry)

function Example() {
  const [loggedIn,setLoggedIn] = useState(false)
  return <HuluRoot open={open} Login={Login} loggedIn={loggedIn} onLoggedInChange={setLoggedIn}
    onLogout={()=>new Promise<void>(resolve=>setTimeout(resolve,450))}
    features={{
      rooms:false,sideChats:false,feed:false,ideas:false,goals:false,schedules:false,
      voiceInput:false,messageShare:false,simulatedPermissions:false,connectors:false,
    }}
    extensions={{recentWork:RecentWork,workDetail:TrackingDetail}}/>
}

createRoot(document.getElementById('root')!).render(<Example/>)
