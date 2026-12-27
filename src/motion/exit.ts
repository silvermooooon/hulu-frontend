import { flushSync } from 'react-dom'
import { motionAllowed } from './preference'
import './exit.css'

export function canMoveSurface() {
  return !document.hidden && !document.documentElement.dataset.ripple && motionAllowed()
}

// Capture only the surface that is leaving. React still unmounts it and restores focus.
export function exitSurface(hide:()=>void, dialog?:HTMLDialogElement) {
  const type = dialog?'dialog-exit':'pane-exit'
  if (!canMoveSurface() || !document.startViewTransition ||
      !CSS.supports('selector(:active-view-transition-type('+type+'))')) return hide()
  if (dialog) dialog.dataset.exiting = ''
  const transition = document.startViewTransition({types:[type],update:()=>flushSync(hide)})
  const interrupt = ()=>transition.skipTransition()
  transition.ready.catch(interrupt)
  document.addEventListener('pointerdown',interrupt,true)
  document.addEventListener('keydown',interrupt,true)
  transition.finished.then(()=>{
    if (dialog) delete dialog.dataset.exiting
    document.removeEventListener('pointerdown',interrupt,true)
    document.removeEventListener('keydown',interrupt,true)
  })
}
