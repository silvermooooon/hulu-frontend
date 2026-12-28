import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const here = name => new URL(name,import.meta.url)
const root = here('../../')
const bundle = await build({
  root:fileURLToPath(root), configFile:false, envFile:false, publicDir:false,
  build:{
    write:false, cssCodeSplit:false, assetsInlineLimit:()=>true,
    rollupOptions:{
      input:fileURLToPath(here('showcase.ts')),
      output:{format:'iife',inlineDynamicImports:true},
    },
  },
})
const js = bundle.output.find(entry=>entry.type==='chunk')
const css = bundle.output.find(entry=>entry.fileName.endsWith('.css'))
if (bundle.output.length!==2 || !js || !css) throw new Error('Expected inline JavaScript and CSS assets')
const app = (await readFile(new URL('index.html',root),'utf8'))
  .replace('</head>',()=>'<style>'+css.source+'</style></head>')
  .replace('<script type="module" src="/src/main.tsx"></script>',()=>'<script>'+js.code.replaceAll('</script','<\\/script')+'</script>')
const page = (await readFile(here('frame.html'),'utf8'))
  .replace('HULU_DOCUMENT',()=>app.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'))
await writeFile(here('../Hulu-Motion.html'),page)
console.log('Hulu-Motion.html',Math.round(Buffer.byteLength(page)/1024)+' KiB')
