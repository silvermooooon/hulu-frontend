export type Booking = {query:string; date:string; slot:string; room:string}

export const pages = {
  example: {domain:'example.com', title:'Example Domain', url:'https://example.com/'},
  details: {domain:'iana.org', title:'Example Domains', url:'https://www.iana.org/help/example-domains'},
  rooms: {domain:'rooms.qimu.example', title:'查找会议室 · 栖木办公', url:'https://rooms.qimu.example/'},
  start: {domain:'新标签页', title:'新标签页', url:''},
}
export type PageKey = keyof typeof pages
export type BrowserTab = {history:PageKey[]; position:number; booking:Booking}
export type BrowserWindow = {tabs:BrowserTab[]; active:number}

export function newTab(page:PageKey):BrowserTab {
  return {history:[page],position:0,booking:{query:'', date:'明天', slot:'14:00–15:00', room:'白桦'}}
}

export function currentPage(tab:BrowserTab) {
  return tab.history[tab.position]
}
