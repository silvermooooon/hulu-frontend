import { useState, type ComponentType } from 'react'
import './styles.css'
import { App } from './app'
import { BrowserSurfaces } from './browser/surface'
import type { OpenSession } from './data/client'
import { SessionProvider } from './data/provider'
import { ExtensionContext, type HuluExtensions } from './extensions'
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
export { useSession, useSnapshot } from './data/session'
export type { HuluExtensionProps, HuluExtensions } from './extensions'
export { useFeatures, type UIFeatures } from './features'
export type HuluRootProps = {
  open: OpenSession
  features?: Partial<UIFeatures>
  extensions?: HuluExtensions
  Login?: ComponentType<{login:()=>void}>
  initiallyLoggedIn?: boolean
  loggedIn?: boolean
  onLoggedInChange?: (loggedIn:boolean)=>void
  onLogout?: ()=>Promise<void>|void
}

export function HuluRoot({
  open,features,extensions={},Login=DefaultLogin,initiallyLoggedIn=true,loggedIn,onLoggedInChange,onLogout,
}:HuluRootProps) {
  const [localLogin,setLocalLogin] = useState(initiallyLoggedIn)
  function changeLogin(next:boolean) {
    if (loggedIn===undefined) setLocalLogin(next)
    onLoggedInChange?.(next)
  }
  return <FeatureProvider features={features}>
    <RippleLayer>
      <Appearance>
        {(loggedIn ?? localLogin)
          ? <SessionProvider open={open}>
              <ExtensionContext.Provider value={extensions}>
                <BrowserSurfaces><App beforeLogout={onLogout} logout={()=>changeLogin(false)}/></BrowserSurfaces>
              </ExtensionContext.Provider>
            </SessionProvider>
          : <Login login={()=>changeLogin(true)}/>}
      </Appearance>
    </RippleLayer>
  </FeatureProvider>
}
