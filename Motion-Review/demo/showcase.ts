import '../../src/main'
import './showcase.css'

type Cue = [after:number,action:()=>void]

const frame = window.frameElement as HTMLIFrameElement
const shell = frame.ownerDocument
const host = shell.defaultView!
const bar = shell.querySelector('nav')!
const chapter = bar.querySelector('strong')!
const pause = bar.querySelector<HTMLButtonElement>('#pause')!
const touch = shell.querySelector<HTMLElement>('#touch')!
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const tour = new AbortController()
const message = '#message-liked'
const steps:Cue[] = [
  [800,showModes],
  [1000,()=>{
    label('团队协作',true)
    tap('.work-mode [data-mode="team"]')
  }],
  [2250,showModes],
  [1000,()=>{
    label('个人工作',true)
    tap('.work-mode [data-mode="personal"]')
  }],
  [1750,()=>{
    label('消息与引用')
    document.querySelector(message)!.setAttribute('data-show-actions','')
  }],
  [550,()=>tap(message+' [aria-label="留下心情"]')],
  [800,()=>tap('.emoji-list button:nth-child(2)')],
  [850,()=>{
    tap(message+' [aria-label="回复"]')
    document.querySelector(message)!.removeAttribute('data-show-actions')
  }],
  [700,()=>typeText('.input-line textarea','再发一份')],
  [400,()=>typeText('.input-line textarea','再发一份复测文件')],
  [300,()=>typeText('.input-line textarea','再发一份复测文件，我先填旧版。')],
  [650,()=>tap('.input-line [aria-label="发送"]')],
  [4450,()=>{
    label('文件分栏',true)
    tap('.stream .row:last-child .file-bubble')
  }],
  [1450,()=>tap('.file-actions [title="更多"]')],
  [950,()=>tap('.file-menu button:first-child')],
  [1200,()=>tap('.file-actions [title="关闭文件"]')],
  [800,()=>{
    label('助手面板',true)
    tap('.agent-trigger')
  }],
  [1350,()=>tap('.ap-tabs [aria-label="批准记录"]')],
  [1150,()=>tap('.ap-tabs [aria-label="身份"]')],
  [1300,()=>tap('.ap-close')],
  [780,()=>{
    label('点子与事项')
    tap('.nav-ideas')
  }],
  [1100,()=>tap('.wp-mark[aria-pressed=false]')],
  [900,()=>tap('.nav-goals')],
  [1200,()=>tap('.work-tabs button:last-child')],
  [1100,()=>tap('.goal-title')],
  [1500,()=>{
    label('搜索与定位')
    tap('.nav-search')
  }],
  [950,()=>typeText('.query input','分享')],
  [420,()=>typeText('.query input','分享会')],
  [1200,()=>tap('.results [aria-selected=true]')],
  [1600,()=>label('演示结束')],
]

let index = 0
let remaining = steps[0][0]
let deadline = 0
let timer = 0
let scale = 1

fit()
host.addEventListener('resize',fit,{signal:tour.signal})
bar.querySelector<HTMLButtonElement>('#exit')!.onclick = explore
bar.querySelector<HTMLButtonElement>('#replay')!.onclick = ()=>host.location.reload()
pause.onclick = ()=>playing(!timer)
for (const event of ['pointerdown','keydown','wheel']) {
  window.addEventListener(event,e=>{if (e.isTrusted) explore()},{capture:true,signal:tour.signal})
}
playing(!reduced.matches)

function fit() {
  const {innerWidth:w,innerHeight:h} = host
  scale = Math.min(1,w/1180,h/710)
  const height = Math.min(h/scale,Math.max(1070,w/scale))
  Object.assign(frame.style,{
    width:w/scale+'px',height:height+'px',top:(h-height*scale)/2+'px',
    transform:'scale('+scale+')',
  })
}

function label(title:string,lower=false) {
  chapter.textContent = title
  bar.classList.toggle('lower',lower)
}

function playing(play:boolean) {
  if (play) {
    deadline = performance.now()+remaining
    timer = window.setTimeout(next,remaining)
  } else if (timer) {
    clearTimeout(timer)
    remaining = Math.max(0,deadline-performance.now())
    timer = 0
  }
  bar.classList.toggle('paused',!play)
  pause.querySelector('span')!.textContent = play?'暂停':index?'继续':'播放'
}

function next() {
  try {
    steps[index][1]()
  } catch (error) {
    console.error(error)
    label('演示中断')
    pause.hidden = true
    return
  }
  index++
  if (index===steps.length) {
    pause.hidden = true
    return
  }
  remaining = steps[index][0]
  playing(true)
}

function explore() {
  clearTimeout(timer)
  tour.abort()
  document.querySelector('[data-show-actions]')?.removeAttribute('data-show-actions')
  bar.remove()
  touch.remove()
  frame.removeAttribute('style')
}

function pointAt(target:Element) {
  const {x,y,width,height} = target.getBoundingClientRect()
  const bounds = frame.getBoundingClientRect()
  touch.style.left = bounds.left+(x+width/2)*scale+'px'
  touch.style.top = bounds.top+(y+height/2)*scale+'px'
}

function showModes() {
  label('悬停头像',true)
  const avatar = document.querySelector<SVGElement>('.agent-trigger .avatar')!
  if (!reduced.matches) {
    pointAt(avatar)
    touch.animate([{opacity:0},{opacity:.9},{opacity:0}],{duration:950})
  }
  avatar.dispatchEvent(new PointerEvent('pointerover',{pointerType:'mouse',bubbles:true}))
}

function tap(selector:string) {
  const target = document.querySelector<HTMLButtonElement>(selector)
  if (!target) throw new Error('找不到演示控件 '+selector)
  if (!reduced.matches) {
    pointAt(target)
    touch.animate([{opacity:.85,scale:.55},{opacity:0,scale:1.6}],{duration:470,easing:'ease-out'})
  }
  target.click()
}

function typeText(selector:string,value:string) {
  const target = document.querySelector<HTMLInputElement|HTMLTextAreaElement>(selector)!
  // Use the same native value change and bubbling event as typing into a controlled React field.
  const prototype = target instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype
  Object.getOwnPropertyDescriptor(prototype,'value')!.set!.call(target,value)
  target.dispatchEvent(new Event('input',{bubbles:true}))
}
