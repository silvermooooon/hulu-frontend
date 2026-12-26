import './booking.css'

export type Booking = {query:string; date:string; slot:string; room:string}

const dates = ['今天', '明天', '后天']
const slots = ['10:00–11:00', '14:00–15:00', '15:00–16:00', '16:00–17:00']
const rooms = [
  {name:'白桦', floor:'A 座 8 层', seats:6, equipment:'视频会议 · 白板', tone:'#76aa99'},
  {name:'云杉', floor:'A 座 12 层', seats:8, equipment:'无线投屏 · 白板', tone:'#829fb9'},
  {name:'银杏', floor:'B 座 3 层', seats:12, equipment:'视频会议 · 投影仪', tone:'#d2a26b'},
  {name:'青松', floor:'B 座 5 层', seats:4, equipment:'无线投屏', tone:'#99a57a'},
]
const occupied = [
  ['银杏', '云杉', '白桦', '青松'],
  ['云杉', '青松', '银杏', '白桦'],
  ['白桦', '银杏', '青松', '云杉'],
]

export const defaultBooking:Booking = {query:'', date:'明天', slot:slots[1], room:'白桦'}

function available({date,slot,query}:Booking) {
  const busy = occupied[dates.indexOf(date)][slots.indexOf(slot)]
  const key = query.replaceAll(' ','').toUpperCase()
  return rooms.filter(room=>room.name!==busy &&
    (room.name + room.floor + room.seats + '人' + room.equipment).replaceAll(' ','').includes(key))
}

export function BookingPage({value,change}:{value:Booking; change:(v:Booking)=>void}) {
  const results = available(value)
  function filter(patch:Partial<Booking>) {
    const next = {...value,...patch}
    if (!available(next).some(room=>room.name===next.room)) next.room = ''
    change(next)
  }
  return <section className="booking-page" aria-label="栖木办公">
    <div className="booking-brand">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="#06856b" d="M3 14Q3 3 15 3h11L14 15v14H3Z"/>
        <path fill="#59b89c" d="M17 16 29 4v8l-6 6 7 11h-8l-5-8Z"/>
      </svg>
      栖木办公
      <span><svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>上海园区</span>
    </div>
    <div className="booking-content">
      <h1>查找会议室</h1>
      <div className="booking-filters">
        <label>
          <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" placeholder="搜索名称、楼层或设备" aria-label="搜索会议室"
            onKeyDown={e=>{if(e.key==='Escape') e.stopPropagation()}}
            value={value.query} onChange={e=>filter({query:e.target.value})}/>
        </label>
        <label>
          <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M4 10h16"/></svg>
          <select aria-label="会议日期" value={value.date} onChange={e=>filter({date:e.target.value})}>
            {dates.map(date=><option key={date}>{date}</option>)}
          </select>
        </label>
        <label>
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          <select aria-label="会议时段" value={value.slot} onChange={e=>filter({slot:e.target.value})}>
            {slots.map(slot=><option key={slot}>{slot}</option>)}
          </select>
        </label>
      </div>
      <h2 aria-live="polite">可用会议室 <span>{results.length}</span></h2>
      {results.map(room=>{
        const selected = room.name===value.room
        return <button key={room.name} className="booking-room" aria-pressed={selected}
          onClick={()=>change({...value,room:room.name})}>
          <RoomArt tone={room.tone}/>
          <span className="booking-info">
            <strong>{room.name}</strong>
            <span>{room.floor}　·　{room.seats} 人</span>
            <span>{room.equipment}</span>
          </span>
          <span className="booking-time">{value.slot}</span>
          <span className="booking-select">{selected?'已选中':'选择'}</span>
        </button>
      })}
      {!results.length && <div className="booking-empty">没有符合条件的会议室
        <button onClick={()=>filter({query:''})}>清空搜索</button>
      </div>}
    </div>
  </section>
}

function RoomArt({tone}:{tone:string}) {
  return <svg className="booking-art" viewBox="0 0 120 80" aria-hidden="true" color={tone}>
    <path fill="#f6f5ef" d="M0 0h120v80H0z"/>
    <path fill="currentColor" opacity=".22" d="M0 0h120v80H0z"/>
    <path fill="currentColor" opacity=".45" d="M0 0h43v54L0 80Z"/>
    <path fill="#fff" opacity=".5" d="M0 80 43 54h77v26Z"/>
    <path fill="#f8ffff" d="M10 0h5v61l-5 3zM17 0h12v54l-12 6zM31 0h7v49l-7 4z"/>
    <rect x="53" y="12" width="43" height="27" rx="2" fill="#33434b"/>
    <path fill="currentColor" d="M55 33q10-14 19-5t20-9v18H55Z"/>
    <path fill="white" opacity=".6" d="M55 36Q74 23 94 31v6H55Z"/>
    <circle cx="84" cy="20" r="3" fill="#fff6d2"/>
    <path fill="#43856e" d="M107 46q-15-11-7-14l6 6q-4-19 3-17 6 2 0 16 10-13 10-4t-12 13"/>
    <path fill="white" d="M100 42h14l-2 14h-10Z"/>
    <path stroke="#37494a" strokeWidth="2.5" d="m43 53-3 16m48-16 4 17"/>
    <path fill="currentColor" d="M46 51V40q0-4 4-4h10q4 0 4 4v11Zm26 0V40q0-4 4-4h10q4 0 4 4v11Z"/>
    <path fill="#b89776" d="M24 52h81v4l-4 2H28l-4-2Z"/>
    <path fill="#f2ce9f" d="M25 51 45 44h40l19 7q4 4-4 4H29q-8 0-4-4"/>
    <path stroke="#344949" strokeWidth="3" d="M42 70v10m45-10v10"/>
    <path fill="currentColor" d="m31 68-2-10q0-4 5-4h14q5 0 5 4v10q0 5-4 5H36q-4 0-5-5Zm45 0V58q0-4 5-4h14q5 0 5 4l-2 10q-1 5-5 5H80q-4 0-4-5Z"/>
  </svg>
}
