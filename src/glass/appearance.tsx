import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { systemReducedMotion } from '../motion/preference'

type Theme = 'classic' | 'glass'
type Mode = 'light' | 'dark'
type AppearanceState = {
  theme: Theme
  mode: Mode
  reduceMotion: boolean
  motionLocked: boolean
  setTheme: (theme:Theme)=>void
  setMode: (mode:Mode)=>void
  setReduceMotion: (reduce:boolean)=>void
}
const AppearanceContext = createContext<AppearanceState | null>(null)

export function Appearance({children}:{children:ReactNode}) {
  const [theme,setTheme] = useState<Theme>('glass')
  const [mode,setMode] = useState<Mode>('light')
  const [motionLocked,setMotionLocked] = useState(!!systemReducedMotion?.matches)
  const [reduceByChoice,setReduceMotion] = useState(false)
  const reduceMotion = motionLocked || reduceByChoice

  useLayoutEffect(()=>{
    function sync(event:MediaQueryListEvent) { setMotionLocked(event.matches) }
    systemReducedMotion?.addEventListener('change',sync)
    return ()=>systemReducedMotion?.removeEventListener('change',sync)
  },[])

  useLayoutEffect(()=>{
    if (!reduceMotion) return
    document.documentElement.dataset.reduceMotion = 'true'
    return ()=>{delete document.documentElement.dataset.reduceMotion}
  },[reduceMotion])

  useLayoutEffect(()=>{
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.mode = mode
    syncThemeColor()
  },[theme,mode])

  return <AppearanceContext.Provider value={{theme,mode,reduceMotion,motionLocked,setTheme,setMode,setReduceMotion}}>
    {children}
  </AppearanceContext.Provider>
}

export function syncThemeColor() {
  const color = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',color)
}

export function useAppearance() {
  const state = useContext(AppearanceContext)
  if (!state) throw new Error('Appearance controls require Appearance')
  return state
}
