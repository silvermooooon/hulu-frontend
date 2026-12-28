import { BookingPage } from './booking'
import { currentPage, type Booking, type BrowserTab, type PageKey } from './local'

type PageProps = {
  tab:BrowserTab
  visit:(key:PageKey)=>void
  book:(value:Booking)=>void
}

export function DemoPage({tab,visit,book}:PageProps) {
  switch (currentPage(tab)) {
    case 'rooms': return <BookingPage value={tab.booking} change={book}/>
    case 'start': return <div className="web-start">
      <h2>Local demo pages</h2>
      <button onClick={()=>visit('example')}>Example Domain<small>example.com</small></button>
      <button onClick={()=>visit('rooms')}>Qimu Office · Find a meeting room<small>rooms.qimu.example</small></button>
    </div>
    case 'details': return <div className="web-info">
      <h1>Example Domains</h1>
      <p>example.com, example.net, and example.org are reserved for documentation and examples.</p>
      <p>This is a local demo. Return to the example page, or open the meeting room finder to try searching and selecting a room.</p>
      <button onClick={()=>visit('example')}>Back to the example page</button>
      <button onClick={()=>visit('rooms')}>Open meeting room finder</button>
    </div>
    case 'example': return <div className="web-example">
      <article>
        <svg viewBox="0 0 36 36" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
          <path d="M18 33Q12 29 2 29V5h5m11 28q6-4 16-4V5Q23 5 18 9Zm0-24Q14 5 7 2v23q7 1 11 8"/>
          <path d="M23 11h1v2l-1 2m4-4h1v2l-1 2"/>
        </svg>
        <p data-agent-target="intro" lang="en">This domain is for use in documentation examples without needing permission. This is not a service: avoid relying on it for testing and monitoring purposes.</p>
        <button data-agent-target="learn" onClick={()=>visit('details')}>Learn more</button>
      </article>
    </div>
  }
}
