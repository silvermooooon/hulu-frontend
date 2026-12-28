import { useEffect, useState } from 'react'
import type { ChatFile, FileService } from './model'

type Preview = {content:string | Blob} | {failed:true}

export function isTextFile(name:string, mimeType:string) {
  return mimeType.startsWith('text/') || /\.(md|markdown|txt|csv|rtf|json|xml|log|ts|py|js|yml|css|html)$/i.test(name)
}

export function useFilePreview(file:ChatFile, service?:FileService) {
  // The editor keeps its initial document while saves update the parent snapshot.
  const [source] = useState(file)
  const [attempt,retry] = useState(0)
  const [result,setResult] = useState<Preview>()
  const local = source.text ?? source.blob
  const decode = local instanceof Blob && isTextFile(source.name,local.type)
  const load = local===undefined ? service?.preview : undefined

  useEffect(()=>{
    if (!decode && !load) return
    const controller = new AbortController()
    const {signal} = controller
    async function read() {
      const data = load ? await load(source,signal) : local
      if (data instanceof Blob && isTextFile(source.name,data.type || source.mimeType || '')) return data.text()
      return data
    }
    read().then(content=>{
      if (!signal.aborted && content!==undefined) setResult({content})
    },()=>{
      if (!signal.aborted) setResult({failed:true})
    })
    return ()=>controller.abort()
  },[source,local,decode,load,attempt])

  const content = result && 'content' in result ? result.content : local
  return {
    text:typeof content==='string' ? content : undefined,
    image:content instanceof Blob && (content.type || source.mimeType)?.startsWith('image/') ? content : undefined,
    loading:!result && !!(decode || load),
    failed:result && 'failed' in result,
    retry:()=>{setResult(undefined);retry(attempt+1)},
  }
}
