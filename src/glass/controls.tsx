import { useAppearance } from './appearance'
import { TransitionButton } from './transitionButton'

function ModeIcon({dark,size=22}:{dark:boolean; size?:number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {dark ? <path d="M20.8 14.45A9.3 9.3 0 0 1 9.55 3.2 9.15 9.15 0 1 0 20.8 14.45Z"/> : <>
      <circle cx="12" cy="12" r="4.2"/>
      <path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7m11 11 1.7 1.7M4.8 19.2l1.7-1.7m11-11 1.7-1.7"/>
    </>}
  </svg>
}

export function AppearanceSwitch() {
  const {theme,mode,setTheme,setMode} = useAppearance()
  const glass = theme === 'glass'
  const dark = mode === 'dark'
  const hint = glass?'Switch to Classic':'Switch to Liquid Glass'
  return <>
    <TransitionButton className="appearance-switch mode-switch" role="switch" aria-checked={dark}
      data-tip={dark?'Switch to light mode':'Switch to dark mode'} aria-label="Dark mode"
      onClick={()=>setMode(dark?'light':'dark')}>
      <ModeIcon dark={!dark}/>
      <span>{dark?'Light':'Dark'}</span>
    </TransitionButton>
    <TransitionButton className="appearance-switch" role="switch" aria-checked={glass}
      data-tip={hint} aria-label="Liquid Glass appearance" onClick={()=>setTheme(glass?'classic':'glass')}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
        <circle cx="12" cy="12" r="9.4"/>
        <path d="M12 2.6a9.4 9.4 0 0 0 0 18.8Z" fill="currentColor" stroke="none"/>
        <path d="M15 6.7a6.3 6.3 0 0 1 3.2 5.3" strokeLinecap="round"/>
      </svg>
      <span>Theme</span>
    </TransitionButton>
  </>
}

export function AppearanceOptions() {
  const {theme,mode,reduceMotion,motionLocked,setTheme,setMode,setReduceMotion} = useAppearance()
  return <>
    <div className="appearance-options" role="group" aria-label="Appearance">
      <strong>Appearance</strong>
      <div>
        <TransitionButton aria-pressed={theme==='classic'} onClick={()=>setTheme('classic')}>Classic</TransitionButton>
        <TransitionButton aria-pressed={theme==='glass'} onClick={()=>setTheme('glass')}>Liquid Glass</TransitionButton>
      </div>
    </div>
    <div className="appearance-options" role="group" aria-label="Color mode">
      <strong>Color mode</strong>
      <div>
        <TransitionButton aria-pressed={mode==='light'} onClick={()=>setMode('light')}><ModeIcon dark={false} size={15}/>Light</TransitionButton>
        <TransitionButton aria-pressed={mode==='dark'} onClick={()=>setMode('dark')}><ModeIcon dark size={15}/>Dark</TransitionButton>
      </div>
    </div>
    <button type="button" className="pref-row" role="switch" aria-checked={reduceMotion}
      disabled={motionLocked} onClick={()=>setReduceMotion(!reduceMotion)}>
      <span>Reduce motion{motionLocked && <small>Enabled by system settings</small>}</span><i/>
    </button>
  </>
}
