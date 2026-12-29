import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { exitSurface } from './motion/exit'

const icons = {
  action: <path d="M14 2 4.5 13H11l-1 9 9.5-11H13Z"/>,
  person: <><circle cx="12" cy="7" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></>,
  room: <><circle cx="9" cy="8" r="3.4"/><path d="M2.5 20v-1.3a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5V20m-.4-15.3a3.4 3.4 0 0 1 0 6.6m2.5 2.6a5 5 0 0 1 3.9 4.8V20"/></>,
  locate: <><circle cx="12" cy="12" r="7.4"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></>,
  chat: <path d="M3 20.8 4 17a8.2 8.2 0 0 1-2-5.4C2 6.8 6.5 3 12 3s10 3.8 10 8.6S17.5 20 12 20c-1.8 0-3.3-.4-4.6-.9Z"/>,
  search: <><circle cx="10.4" cy="10.4" r="8.1"/><path d="m16.4 16.4 6 6"/></>,
  feed: <><path d="M6.4 6.5H4a2.1 2.1 0 0 0-2 2V20a2 2 0 0 0 2 2h15.8a2.2 2.2 0 0 0 2.2-2.2V4.2A2.2 2.2 0 0 0 19.8 2H8.6a2.2 2.2 0 0 0-2.2 2.2v15.6A2.2 2.2 0 0 1 4.2 22M11 7h6.6M11 10.5h4.2"/></>,
  ideas: <path d="M8.3 16C8 13 4.8 12.4 4.8 8.1a7.2 7.2 0 0 1 14.4 0c0 4.2-3.1 5-3.5 7.9v3.1c0 .9-.9 1.4-1.5 1.4L13.6 22h-3.2l-.6-1.5c-.8 0-1.5-.6-1.5-1.4ZM8.3 16.4h7.4M10 20.4h4"/>,
  goals: <><rect x="3" y="3" width="18" height="18" rx="3.6"/><path d="m7.5 12.6 3.3 4 5.9-8.1"/></>,
  spaces: <><rect x="3" y="3" width="7" height="7" rx="1" transform="rotate(45 6.5 6.5)"/><path d="m13.3 10 4.5-7.4a.5.5 0 0 1 .9 0L22.3 10Z"/><rect x="14" y="14.2" width="7.6" height="7.6" rx="1.2"/><circle cx="6.3" cy="18" r="4"/></>,
  menu: <path d="M2.5 8h19m-19 8h19"/>,
  list: <path d="M2.5 6h19M2.5 12h19m-19 6h19"/>,
  more: <path strokeWidth="3.2" d="M4 12h.01M12 12h.01M20 12h.01"/>,
  plus: <path d="M4 12h16M12 4v16"/>,
  close: <path d="M5 5l14 14M5 19 19 5"/>,
  check: <path d="m4 12 5 5 11-11"/>,
  trash: <path d="M3 6h18M9 6V3h6v3m-10 0 1.2 14a1 1 0 0 0 1 1h9.6a1 1 0 0 0 1-1L19 6m-9 4v7m4-7v7"/>,
  back: <path d="M20 12H4m7-7-7 7 7 7"/>,
  chevronRight: <path d="m9 5 7 7-7 7"/>,
  chevronDown: <path d="m5 9 7 7 7-7"/>,
  edit: <path d="m3 21 4.5-1.2L20.6 6.7A2.6 2.6 0 0 0 17 3L3.9 16.1ZM15.3 5l3.8 3.8"/>,
  file: <path d="M6.5 2h8L20 7.6V20a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM14 2v6h6M8 12h8m-8 4h5"/>,
  code: <path d="m7 9-3 3 3 3m10-6 3 3-3 3m-3-8-4 10"/>,
  panel: <><rect x="1.6" y="3.5" width="20.8" height="17" rx="3.6"/><rect fill="currentColor" stroke="none" x="4.6" y="6.4" width="4.3" height="11.2" rx="1.5"/></>,
  copy: <><rect x="8" y="8" width="13" height="14" rx="3"/><path d="M15 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2"/></>,
  share: <path d="M12 14V2m-4 4 4-4 4 4M8 10H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-3"/>,
  download: <path d="M7 7H5a2 2 0 0 0-2 2v11c0 1.2.9 2 2 2h14c1.1 0 2-.8 2-2V9a2 2 0 0 0-2-2h-2m-5-5v15m-4-4 4 4 4-4"/>,
  folder: <path d="M2 6a2 2 0 0 1 2-2h6l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 10h20"/>,
  clock: <><circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/></>,
  star: <path d="m12 2 3 6.7 7 .8-5.3 5 1.5 7L12 18l-6.2 3.5 1.5-7-5.3-5 7-.8Z"/>,
  reply: <path d="M10 5 2.5 12l7.5 7v-4.4c5.5 0 9 1.1 12 5C21 13 17 9.3 10 9.3Z"/>,
  reaction: <><path d="M21.6 11.3A9.5 9.5 0 1 1 13 2.5M19 2v6m-3-3h6M8 14.6a4.9 4.9 0 0 0 8 0"/><path d="M8.6 10.4v.4m6.5-.4v.4" strokeWidth="2.2"/></>,
  mic: <><rect x="8.5" y="1.5" width="7" height="12.5" rx="3.5"/><path d="M4.5 10a7.5 7.5 0 0 0 15 0M12 17.5v4M8.5 22h7"/></>,
  send: <path d="M12 20V4m-7 7 7-7 7 7" strokeWidth="2.4"/>,
  down: <path d="M12 4v16m-7-7 7 7 7-7"/>,
  stop: <rect fill="currentColor" stroke="none" x="5" y="5" width="14" height="14" rx="3"/>,
  archive: <path d="M4 9v11h16V9M2 4h20v5H2ZM9 13h6"/>,
  settings: <><path d="M3 7h5m5 0h8M3 17h10m5 0h3"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/></>,
  logout: <path d="M11 3H4v18h7m-2-9h13m-5-5 5 5-5 5"/>,
}

export type IconName = keyof typeof icons
export function Icon({name, size=20}: {name: IconName; size?: number}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

type OverlayProps = {close: () => void; children: ReactNode; className?: string}

type PopoverProps = OverlayProps & {anchor:HTMLElement; bottomBoundary?:RefObject<HTMLElement|null>}

export function Popover({anchor, bottomBoundary, close, children, className=''}: PopoverProps) {
  const menu = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const node = menu.current!
    const boundary = bottomBoundary?.current
    function position() {
      const r = anchor.getBoundingClientRect()
      const bottom = Math.min(innerHeight, boundary?.getBoundingClientRect().top ?? innerHeight) - 8
      const edge = Math.min(bottom, r.top - 6)
      const above = edge - 8
      const below = bottom - r.bottom - 6
      // Reserve the roomier side before a constrained menu expands, keeping its near edge fixed.
      const down = boundary ? below>=above : below>=node.scrollHeight
      const top = down ? r.bottom+6 : Math.max(8,edge-node.scrollHeight)
      const left = Math.max(8, Math.min(innerWidth - node.offsetWidth - 8, r.left + (r.width - node.offsetWidth) / 2))
      const origin = r.left+r.width/2-left
      if (boundary) {
        node.dataset.side = down?'below':'above'
        node.style.maxHeight = Math.max(0,above,below)+'px'
      }
      Object.assign(node.style,{
        left:left+'px',top:boundary && !down?'auto':top+'px',
        bottom:boundary && !down?innerHeight-edge+'px':'auto',
        transformOrigin:origin+'px '+(down?'top':'bottom'),
      })
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(boundary ?? node)
    window.addEventListener('resize',position)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize',position)
    }
  }, [anchor,bottomBoundary])
  useEffect(() => {
    function dismiss(event: Event) {
      const target = event.target as Node
      if (!menu.current?.contains(target) && !anchor.contains(target)) close()
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation()
        close()
        anchor.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('wheel', dismiss, true)
    document.addEventListener('keydown', escape, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('wheel', dismiss, true)
      document.removeEventListener('keydown', escape, true)
    }
  }, [anchor, close])
  return createPortal(<div ref={menu} className={'popover '+className}>{children}</div>, document.body)
}

type DialogProps = OverlayProps & {title:string; ariaLabel?:string; dismissRef?:RefObject<(()=>void)|null>}

export function Dialog({title, ariaLabel=title, close, children, className='', dismissRef}:DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const dismiss = ()=>exitSurface(close,ref.current!)
  useImperativeHandle(dismissRef,()=>dismiss)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLInputElement>('input:not([type=radio])')?.focus()
    return () => dialog.close()
  }, [])
  return createPortal(<dialog className={className} aria-label={ariaLabel} ref={ref}
    onCancel={event=>{event.preventDefault();dismiss()}}
    onClick={event => { if (event.target === ref.current) dismiss() }}>
    <div className="dialog-body">
      <header><h2>{title}</h2><button className="round" aria-label="Close" onClick={dismiss}><Icon name="close" size={18}/></button></header>
      {children}
    </div>
  </dialog>, document.body)
}

export function SplitHandle({label,onResize}:{label:string; onResize:(width?:number)=>void}) {
  function resize(event:PointerEvent<HTMLDivElement>) {
    const separator = event.currentTarget
    const pane = separator.previousElementSibling as HTMLElement
    const start = separator.getBoundingClientRect().left - pane.getBoundingClientRect().width
    let width:number | undefined
    separator.setPointerCapture(event.pointerId)
    // Update only this pane while dragging, then save the shared width on release.
    separator.onpointermove = e=>{
      width = Math.max(0,e.clientX - start)
      pane.style.width = width+'px'
    }
    separator.onlostpointercapture = ()=>{
      separator.onpointermove = null
      if (width!==undefined) onResize(width)
    }
  }

  function resetWidth(event:MouseEvent<HTMLDivElement>) {
    const pane = event.currentTarget.previousElementSibling as HTMLElement
    pane.style.removeProperty('width')
    onResize()
  }

  return <div className="resize" role="separator" aria-label={label} onPointerDown={resize} onDoubleClick={resetWidth}/>
}

export async function copyText(text: string, toast: (message:string)=>void) {
  try {
    await navigator.clipboard.writeText(text)
    toast('Copied.')
  } catch {
    toast('Clipboard access is unavailable. Copy the text manually.')
  }
}
