export interface ChatFile {
  id?: string
  name: string
  kind?: 'workspace' | 'delivery' | 'snapshot'
  mimeType?: string
  size?: number
  permissions?: {
    edit?: boolean
    delete?: boolean
    download?: boolean
    saveCopy?: boolean
  }
  createdAt?: number
  modifiedAt?: number
  text?: string
  blob?: File
}

export type Attachment = ChatFile & {id:string}

export type FileService = {
  preview?: (file:ChatFile, signal:AbortSignal)=>Promise<string | Blob>
  download?: (file:ChatFile)=>Promise<Blob>
  saveCopy?: (file:ChatFile)=>Promise<void>
  upload?: (file:File, signal:AbortSignal, progress:(percent:number)=>void)=>Promise<Attachment>
}

export function fileAccess(file:ChatFile, service?:FileService) {
  const {permissions,kind} = file
  const mutable = kind!=='delivery' && kind!=='snapshot'
  return {
    edit:mutable && permissions?.edit!==false,
    delete:mutable && permissions?.delete!==false,
    download:downloadSource(file,service)!==undefined,
    saveCopy:!!service?.saveCopy && (permissions?.saveCopy ?? kind==='snapshot'),
  }
}

function downloadSource(file:ChatFile, service?:FileService) {
  if (file.permissions?.download===false) return
  // Preview content can be a conversion. Always download the original bytes when available.
  return file.blob ?? file.text ?? service?.download
}

export async function downloadFile(file:ChatFile, service?:FileService) {
  const source = downloadSource(file,service)
  if (source===undefined) return
  const content = typeof source==='function' ? await source(file) : source
  const data = typeof content==='string' ? new Blob([content], {type:file.mimeType || 'text/plain;charset=utf-8'}) : content
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = file.name
  link.click()
  window.setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
