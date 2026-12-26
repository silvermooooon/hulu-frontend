import { useId } from 'react'
import './avatar.css'

export const statusLabels = {
  idle: '已连接', thinking: '思考中', working: '执行中', done: '已完成', offline: '已离线',
}

export type Agent = { name: string; status: keyof typeof statusLabels }

export function Avatar({ status, size }: { status: Agent['status']; size: number }) {
  const id = useId()
  const paint = (name: string) => `url(#${id}${name})`

  return (
    <svg className={`avatar avatar-${status}`} width={size} height={size}
      viewBox="0 0 128 128" role="img" aria-label={statusLabels[status]}>
      <defs>
        <radialGradient id={id+'sky'} cx=".38" cy=".12" r=".92">
          <stop stopColor="#ffffff"/><stop offset="1" stopColor="#d9e3ee"/>
        </radialGradient>
        <linearGradient id={id+'rim'} x2=".16" y2="1">
          <stop stopColor="white"/><stop offset=".5" stopColor="#e0e6ee"/>
          <stop offset="1" stopColor="#99a6b9"/>
        </linearGradient>
        <radialGradient id={id+'shell'} cx=".47" cy=".26" r=".72">
          <stop stopColor="#fff"/><stop offset=".66" stopColor="#f6f9ff"/>
          <stop offset="1" stopColor="#c5cedb"/>
        </radialGradient>
        <linearGradient id={id+'glass'} x1=".2" x2=".52" y2="1">
          <stop stopColor="#424e61"/><stop offset=".4" stopColor="#182132"/>
          <stop offset="1" stopColor="#080c15"/>
        </linearGradient>
        <clipPath id={id+'round'}><circle cx="64" cy="64" r="63"/></clipPath>
      </defs>
      <g clipPath={paint('round')}>
        <circle cx="64" cy="64" r="63" fill={paint('sky')}/>
        <rect x="41" y="87" width="46" height="31" rx="13" fill="#808da1"/>
        <path d="M21 130Q23 102 64 102T107 130" fill={paint('shell')}/>
        <g className="bot-head">
          <rect x="6" y="50" width="116" height="29" rx="11" fill={paint('rim')} stroke="#b6c1d1"/>
          <rect x="15" y="45" width="98" height="39" rx="10" fill="#768396"/>
          <path d="M64 19C30 19 16 34 16 62C16 90 30 102 64 102S112 90 112 62C112 34 98 19 64 19Z"
            fill={paint('shell')} stroke={paint('rim')} strokeWidth="2"/>
          <path d="M37 29C46 24 68 21 84 26" stroke="white" strokeWidth="3" fill="none" strokeLinecap="round"/>
          <rect x="23" y="39" width="82" height="54" rx="26" fill={paint('rim')}/>
          <rect x="24" y="40" width="80" height="50" rx="24" fill={paint('glass')} stroke="#111928"/>
          <path d="M33 53Q40 41 61 44" stroke="#ffffff52" strokeWidth="2" fill="none" strokeLinecap="round"/>
          <g className="bot-face" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" fill="none">
            {status === 'working' ? [46, 58, 70, 82].map(x =>
              <path className="bot-bar" key={x} d={`M${x} 59v12`} strokeWidth="5"/>) :
            status === 'done' ? <path d="M40 69q7-15 14 0m20 0q7-15 14 0" strokeWidth="5"/> :
            status === 'offline' ? <path d="M40 69h13m22 0h13" strokeWidth="4"/> :
            <path d="M47 60v11m34-11v11"/>}
          </g>
        </g>
      </g>
      <circle cx="64" cy="64" r="63" fill="none" stroke="#1224400e"/>
    </svg>
  )
}
