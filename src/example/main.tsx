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

createRoot(document.getElementById('root')!).render(
  <HuluRoot open={signal=>openExample(signal,retry)} Login={Login} initiallyLoggedIn={false}
    features={{
      rooms:false,sideChats:false,feed:false,ideas:false,goals:false,schedules:false,
      voiceInput:false,messageShare:false,simulatedPermissions:false,connectors:false,
    }}
    extensions={{recentWork:RecentWork,workDetail:TrackingDetail}}/>
)
