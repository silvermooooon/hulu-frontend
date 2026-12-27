export interface ChatFile {
  id?: string
  name: string
  createdAt?: number
  modifiedAt?: number
  text?: string
  blob?: File
}

export function downloadFile(file:ChatFile) {
  const data = file.blob ?? new Blob([file.text ?? ''], {type:'text/plain;charset=utf-8'})
  const link = document.createElement('a')
  link.href = URL.createObjectURL(data)
  link.download = file.name
  link.click()
  window.setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
