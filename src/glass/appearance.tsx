import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'

type Theme = 'classic' | 'glass'
type Mode = 'light' | 'dark'
type AppearanceState = {
  theme: Theme
  mode: Mode
  setTheme: (theme:Theme)=>void
  setMode: (mode:Mode)=>void
}
const AppearanceContext = createContext<AppearanceState | null>(null)

export function Appearance({children}:{children:ReactNode}) {
  const [theme,setTheme] = useState<Theme>('glass')
  const [mode,setMode] = useState<Mode>('light')

  useLayoutEffect(()=>{
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.mode = mode
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',getComputedStyle(root).getPropertyValue('--paper').trim())
  },[theme,mode])

  return <AppearanceContext.Provider value={{theme,mode,setTheme,setMode}}>
    {children}
  </AppearanceContext.Provider>
}

export function useAppearance() {
  const state = useContext(AppearanceContext)
  if (!state) throw new Error('外观控件需要 Appearance')
  return state
}
