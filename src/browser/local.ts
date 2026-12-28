export type Booking = {query:string; date:string; slot:string; room:string}

export const pages = {
  example: {domain:'example.com', title:'Example Domain', url:'https://example.com/'},
  details: {domain:'iana.org', title:'Example Domains', url:'https://www.iana.org/help/example-domains'},
  rooms: {domain:'rooms.qimu.example', title:'Find a meeting room · Qimu Office', url:'https://rooms.qimu.example/'},
  start: {domain:'New tab', title:'New tab', url:''},
}
export type PageKey = keyof typeof pages
export type BrowserTab = {history:PageKey[]; position:number; booking:Booking}
export type BrowserWindow = {tabs:BrowserTab[]; active:number}

export function newTab(page:PageKey):BrowserTab {
  return {history:[page],position:0,booking:{query:'', date:'Tomorrow', slot:'2:00–3:00 PM', room:'Birch'}}
}

export function currentPage(tab:BrowserTab) {
  return tab.history[tab.position]
}
