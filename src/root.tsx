import { useState, type ComponentType } from 'react'
import './styles.css'
import { App } from './app'
import { BrowserSurfaces } from './browser/surface'
import type { OpenSession } from './data/client'
import { SessionProvider } from './data/provider'
import { FeatureProvider, type UIFeatures } from './features'
import { Appearance } from './glass/appearance'
import { RippleLayer } from './glass/ripple'
import { Login as DefaultLogin } from './workspace/preferences'
import './glass/theme.css'
import './glass/colors.css'
import './glass/workPalette.css'
import './motion/index.css'
import './glass/accessibility.css'

export type { HuluClient, OpenSession } from './data/client'
export type { UIFeatures } from './features'
export type HuluRootProps = {
  open: OpenSession
  features?: Partial<UIFeatures>
  Login?: ComponentType<{login:()=>void}>
  initiallyLoggedIn?: boolean
}

export function HuluRoot({open,features,Login=DefaultLogin,initiallyLoggedIn=true}:HuluRootProps) {
  const [loggedIn,login] = useState(initiallyLoggedIn)
  return <FeatureProvider features={features}>
    <RippleLayer>
      <Appearance>
        {loggedIn
          ? <SessionProvider open={open}>
              <BrowserSurfaces><App logout={()=>login(false)}/></BrowserSurfaces>
            </SessionProvider>
          : <Login login={()=>login(true)}/>}
      </Appearance>
    </RippleLayer>
  </FeatureProvider>
}
