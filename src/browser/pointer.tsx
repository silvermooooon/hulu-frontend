import './pointer.css'

export type PointerPosition = {x:number; y:number; pressed:boolean}

export function AgentPointer({x,y,pressed}:PointerPosition) {
  return <div className="web-pointer" aria-hidden="true" data-pressed={pressed}
      style={{transform:'translate('+x+'px,'+y+'px)'}}>
    <svg width="23" height="26" viewBox="0 0 23 26">
      <path d="M2 2 21 15l-9 1-5 8Z" fill="currentColor" stroke="white" strokeWidth="2" strokeLinejoin="round"/>
    </svg>
  </div>
}
