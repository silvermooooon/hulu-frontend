import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { App } from './app'
import { BrowserSurfaces } from './browser/surface'
import { SessionProvider } from './data/provider'
import { openDemo } from './demo'
import { Appearance } from './glass/appearance'
import { RippleLayer } from './glass/ripple'
import { Login } from './workspace/preferences'
import './glass/theme.css'
import './glass/colors.css'
import './glass/workPalette.css'
import './motion/index.css'
import './glass/accessibility.css'

function Root() {
  const [loggedIn,login] = useState(true)
  return <RippleLayer>
    <Appearance>
      {loggedIn
        ? <SessionProvider open={openDemo}>
            <BrowserSurfaces><App logout={()=>login(false)}/></BrowserSurfaces>
          </SessionProvider>
        : <Login login={()=>login(true)}/>}
    </Appearance>
  </RippleLayer>
}

createRoot(document.getElementById('root')!).render(<Root/>)
