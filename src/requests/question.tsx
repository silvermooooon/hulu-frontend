import { Icon } from '../ui'
import type { ChatRequest } from './model'
import './question.css'

export function QuestionCard({card,paused,choose}:{
  card:Extract<ChatRequest,{kind:'decision'}>
  paused:boolean
  choose:(choiceId:string)=>void
}) {
  return <div className="bubble ask-card" role="group" aria-label={card.title}>
    <div>{card.title}</div>
    {card.choices.map(({id,label})=>{
      const chosen = card.result?.kind==='choice' && id===card.result.choiceId
      return <button key={id} disabled={paused||!!card.result} aria-pressed={chosen}
        onClick={()=>choose(id)}>
        {label}{chosen && <i><Icon name="check" size={10}/></i>}
      </button>
    })}
  </div>
}
