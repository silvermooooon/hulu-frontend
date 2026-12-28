import './booking.css'

import type { Booking } from './local'

const dates = ['Today', 'Tomorrow', 'Day after tomorrow']
const slots = ['10:00–11:00 AM', '2:00–3:00 PM', '3:00–4:00 PM', '4:00–5:00 PM']
const rooms = [
  {name:'Birch', floor:'Building A, 8th floor', seats:6, equipment:'Video conferencing · Whiteboard', tone:'#76aa99'},
  {name:'Spruce', floor:'Building A, 12th floor', seats:8, equipment:'Wireless display · Whiteboard', tone:'#829fb9'},
  {name:'Ginkgo', floor:'Building B, 3rd floor', seats:12, equipment:'Video conferencing · Projector', tone:'#d2a26b'},
  {name:'Pine', floor:'Building B, 5th floor', seats:4, equipment:'Wireless display', tone:'#99a57a'},
] as const
const occupied = [
  ['Ginkgo', 'Spruce', 'Birch', 'Pine'],
  ['Spruce', 'Pine', 'Ginkgo', 'Birch'],
  ['Birch', 'Ginkgo', 'Pine', 'Spruce'],
]

function available({date,slot,query}:Booking) {
  const busy = occupied[dates.indexOf(date)][slots.indexOf(slot)]
  const key = query.trim().toLowerCase()
  return rooms.filter(room=>room.name!==busy &&
    [room.name,room.floor,room.seats+' people',room.equipment].some(field=>field.toLowerCase().includes(key)))
}

export function BookingPage({value,change}:{value:Booking; change:(v:Booking)=>void}) {
  const results = available(value)
  function filter(patch:Partial<Booking>) {
    const next = {...value,...patch}
    if (!available(next).some(room=>room.name===next.room)) next.room = ''
    change(next)
  }
  return <section className="booking-page" aria-label="Qimu Office">
    <div className="booking-brand">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="#06856b" d="M3 14Q3 3 15 3h11L14 15v14H3Z"/>
        <path fill="#59b89c" d="M17 16 29 4v8l-6 6 7 11h-8l-5-8Z"/>
      </svg>
      Qimu Office
      <span><svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>Shanghai campus</span>
    </div>
    <div className="booking-content">
      <h1>Find a meeting room</h1>
      <div className="booking-filters">
        <label>
          <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" placeholder="Search rooms, floors, or equipment" aria-label="Search meeting rooms"
            onKeyDown={e=>{if(e.key==='Escape') e.stopPropagation()}}
            value={value.query} onChange={e=>filter({query:e.target.value})}/>
        </label>
        <label>
          <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M4 10h16"/></svg>
          <select data-agent-target="date" aria-label="Meeting date" value={value.date} onChange={e=>filter({date:e.target.value})}>
            {dates.map(date=><option key={date}>{date}</option>)}
          </select>
        </label>
        <label>
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          <select data-agent-target="slot" aria-label="Meeting time" value={value.slot} onChange={e=>filter({slot:e.target.value})}>
            {slots.map(slot=><option key={slot}>{slot}</option>)}
          </select>
        </label>
      </div>
      <h2 aria-live="polite">Available rooms <span>{results.length}</span></h2>
      {results.map(room=>{
        const selected = room.name===value.room
        return <button key={room.name} className="booking-room" aria-pressed={selected}
          onClick={()=>change({...value,room:room.name})}>
          <RoomArt tone={room.tone} seats={room.seats}/>
          <span className="booking-info">
            <strong>{room.name}</strong>
            <span>{room.floor} · {room.seats} people</span>
            <span>{room.equipment}</span>
          </span>
          <span className="booking-time">{value.slot}</span>
          <span className="booking-select" data-agent-target={selected?'room':undefined}>{selected?'Selected':'Select'}</span>
        </button>
      })}
      {!results.length && <div className="booking-empty">No rooms match your filters.
        <button onClick={()=>filter({query:''})}>Clear search</button>
      </div>}
    </div>
  </section>
}

const tables = {
  4:  {width:34, height:34, radius:17, ends:true},
  6:  {width:52, height:30, radius:15, ends:true},
  8:  {width:68, height:32, radius:7, ends:false},
  12: {width:74, height:28, radius:3, ends:true},
}

const chair = <g>
  <rect x="-6" y="-5" width="12" height="12" rx="4" fill="#344949" opacity=".22"/>
  <rect x="-6" y="-6" width="12" height="11" rx="4" fill="currentColor" stroke="#344949" strokeWidth=".8"/>
  <path d="M-5-2Q-5-5 0-5T5-2" stroke="#344949" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
</g>

function RoomArt({tone,seats}:{tone:string; seats:keyof typeof tables}) {
  const {width,height,radius,ends} = tables[seats]
  const perSide = (seats - (ends ? 2 : 0))/2
  const top = {x:-width/2, y:-height/2, width, height, rx:radius}
  const rug = width + (ends ? 32 : 18)
  return <svg className="booking-art" viewBox="0 0 120 80" aria-hidden="true" color={tone}>
    <path fill="#f6f5ef" d="M0 0h120v80H0z"/>
    <path fill="currentColor" opacity=".22" d="M0 0h120v80H0z"/>
    <path stroke="#344949" opacity=".08" d="M0 16h120M0 32h120M0 48h120M0 64h120"/>
    <path fill="#fff" opacity=".55" d="M0 6l120 35v15L0 21zM0 25l120 35v15L0 40zM0 44l120 35v1H72L0 59z"/>
    <path fill="#f8ffff" d="M0 6h4v15H0zM0 25h4v15H0zM0 44h4v15H0z"/>
    <g transform="translate(60 40)">
      <rect x={-rug/2} y="-32" width={rug} height="64" rx={radius*2} fill="currentColor" opacity=".38"/>
      <g transform={seats===4?'rotate(45)':undefined}>
        {[0,180].map(angle=><g key={angle} transform={`rotate(${angle})`}>
          {Array.from({length:perSide},(_,i)=>
            <g key={i} transform={`translate(${width*((i+.5)/perSide-.5)} ${-height/2-5})`}>{chair}</g>)}
          {ends && <g transform={`translate(${width/2+5} 0) rotate(90)`}>{chair}</g>}
        </g>)}
      </g>
      <rect {...top} transform="translate(1 2)" fill="#344949" opacity=".24"/>
      <rect {...top} fill={seats===8?'#f9e7cd':'#f2ce9f'} stroke="#b89776"/>
      {seats===12 && <>
        <path d="M0-14v28" stroke="#b89776"/>
        <path d="M-9 0h18" stroke="#79634d" strokeWidth="3" strokeLinecap="round"/>
      </>}
      {seats===8 ? <g transform="translate(-19 -1) rotate(8)">
        <rect x="-8" y="-6" width="16" height="12" rx="2" fill="#647a8a"/>
        <path stroke="#bfcfd7" strokeWidth="2" d="M-6-2H6M-6 1H6"/>
        <path stroke="#344949" strokeWidth="3" strokeLinecap="round" d="M-8 6H8"/>
      </g> : <g transform={`translate(${-width/3} -5) rotate(-9)`}>
        <rect width="9" height="11" rx="1" fill="#fffdf4"/>
        <path stroke="#829fb9" d="M2 3h5M2 5h4M2 7h5"/>
      </g>}
      <circle cx={width*.3} cy={seats===8?-5:4} r="3.5" fill="#795944" stroke="white" strokeWidth="2"/>
    </g>
    <path stroke="#33434b" strokeWidth="3" strokeLinecap="round" d={seats===12?'M40 4h40':'M114 24v32'}/>
    <g transform={seats===6||seats===12?'translate(108 12)':'translate(18 67)'}>
      <circle cy="2" r="8" fill="#344949" opacity=".2"/>
      <circle r="7" fill="#fffdf4"/>
      <path fill="#43856e" d="M0 0Q-11 1-10-7Q-2-9 0 0Q0-11 7-10Q10-4 0 0Q9-4 11 4Q4 8 0 0"/>
      <path fill="#80aa73" d="M0 0Q7 3 3 10Q-4 7 0 0Q-3 8-10 6Q-10-1 0 0"/>
    </g>
  </svg>
}
