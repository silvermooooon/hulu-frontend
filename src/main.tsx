import { createRoot } from 'react-dom/client'
import { HuluRoot } from './root'
import { openDemo } from './demo'

createRoot(document.getElementById('root')!).render(<HuluRoot open={openDemo}/>)
