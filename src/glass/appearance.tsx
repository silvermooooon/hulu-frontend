import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'

type Theme = 'classic' | 'glass'
const AppearanceContext = createContext<{theme:Theme; select:(theme:Theme)=>void}>(null!)

export function Appearance({children}:{children:ReactNode}) {
  const [theme,select] = useState<Theme>('glass')
  useLayoutEffect(()=>{
    document.documentElement.dataset.theme = theme
  },[theme])
  return <AppearanceContext.Provider value={{theme,select}}>{children}</AppearanceContext.Provider>
}

export function AppearanceSwitch() {
  const {theme,select} = useContext(AppearanceContext)
  const glass = theme === 'glass'
  const hint = glass?'切换到经典':'切换到 Liquid Glass'
  return <button className="appearance-switch" role="switch" aria-checked={glass}
    data-tip={hint} aria-label="Liquid Glass 外观" onClick={()=>select(glass?'classic':'glass')}>
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
      <circle cx="12" cy="12" r="9.4"/>
      <path d="M12 2.6a9.4 9.4 0 0 0 0 18.8Z" fill="currentColor" stroke="none"/>
      <path d="M15 6.7a6.3 6.3 0 0 1 3.2 5.3" strokeLinecap="round"/>
    </svg>
    <span>外观</span>
  </button>
}

export function AppearanceOptions() {
  const {theme,select} = useContext(AppearanceContext)
  return <div className="appearance-options" role="group" aria-label="外观">
    <strong>外观</strong>
    <div>
      <button aria-pressed={theme==='classic'} onClick={()=>select('classic')}>经典</button>
      <button aria-pressed={theme==='glass'} onClick={()=>select('glass')}>Liquid Glass</button>
    </div>
  </div>
}

export function useGlass() {
  return useContext(AppearanceContext).theme === 'glass'
}
