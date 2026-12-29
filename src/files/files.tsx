import { useContext, useEffect, useRef, useState } from 'react'
import { SessionContext } from '../data/session'
import { Icon, Popover, copyText } from '../ui'
import { Lens } from '../glass/lens'
import { Markdown } from './markdown'
import { downloadFile, fileAccess, type ChatFile } from './model'
import { useFilePreview } from './preview'
import './files.css'

const isMarkdown = (file: ChatFile) => /\.(md|markdown)$/i.test(file.name)
const fileTitle = (file: ChatFile) => file.name.replace(/\.(md|markdown)$/i, '')

export function FileCard({ file, preview = false }: { file: ChatFile; preview?: boolean }) {
  const markdown = isMarkdown(file)
  const showPreview = preview && markdown && file.text!==undefined
  const format = markdown ? undefined : file.name.match(/^(.+)\.([a-z0-9]{1,6})$/i)
  return <div className={showPreview ? 'file-card has-preview' : 'file-card'}>
    {showPreview && <div className="file-thumb" aria-hidden="true" inert>
      <Markdown text={file.text ?? ''} className="file-page" />
    </div>}
    <div className="file-meta" title={file.name}>
      {markdown
        ? <span className="file-paper" aria-hidden="true">MD</span>
        : <span className="file-type-icon" aria-hidden="true">
          {format ? format[2].toUpperCase() : <Icon name="file" size={16}/>}
        </span>}
      <div className="file-label"><strong>{format?.[1] || fileTitle(file) || file.name}</strong></div>
    </div>
  </div>
}

const formats = [
  { command: 'bold', label: 'Bold', content: <b>B</b> },
  { command: 'italic', label: 'Italic', content: <i>I</i> },
  { command: 'h1', label: 'Heading 1', content: 'H1' },
  { command: 'h2', label: 'Heading 2', content: 'H2' },
  { command: 'h3', label: 'Heading 3', content: 'H3' },
  { command: 'insertUnorderedList', label: 'Bulleted list', content:
    <svg viewBox="0 0 22 18"><path d="M6 4h14M6 9h14M6 14h14M2 4h.2M2 9h.2M2 14h.2"/></svg> },
  { command: 'insertOrderedList', label: 'Numbered list', content:
    <svg viewBox="0 0 22 18">
      <path d="M7 4h13M7 9h13M7 14h13"/>
      <text x="1" y="6">1</text><text x="1" y="11">2</text><text x="1" y="16">3</text>
    </svg> }
]

interface FileViewProps {
  file: ChatFile
  close: () => void
  toggleChat: () => boolean
  toast: (text: string) => void
  remove?: () => void
  onEdit?: (text: string) => void
}

export function FileView(props: FileViewProps) {
  return <FilePane key={props.file.id ?? props.file.name} {...props}/>
}

function FilePane({ file, close, toggleChat, toast, remove, onEdit }: FileViewProps) {
  const service = useContext(SessionContext)?.files
  const access = fileAccess(file,service)
  const {text,image,loading,failed,retry} = useFilePreview(file,service)
  const hasText = text!==undefined
  const markdown = hasText && isMarkdown(file)
  const editable = markdown && access.edit && !!onEdit
  const canRemove = access.delete && !!remove
  const rawRtf = hasText && /\.rtf$/i.test(file.name)
  const showMenu = hasText || access.download || access.saveCopy || canRemove
  const [raw, setRaw] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [menu, setMenu] = useState<HTMLButtonElement | null>(null)
  const [active, setActive] = useState<string[]>([])
  const article = useRef<HTMLDivElement>(null)
  const [operation,setOperation] = useState<'download'|'saveCopy'>()
  const [changes,setDraft] = useState<string>()
  const draft = changes ?? text ?? ''
  const dirty = useRef(false)

  // Read the editable DOM only when saving or opening the file menu.
  function readDraft() {
    if (!dirty.current) return draft
    const text = toMarkdown(article.current!).trim()
    dirty.current = false
    setDraft(text)
    return text
  }

  function refreshFormat() {
    const block = document.queryCommandValue('formatBlock').toLowerCase()
    const next = formats.map(item => item.command).filter(command =>
      command.startsWith('h') ? block === command : document.queryCommandState(command)
    )
    setActive(current => current.length === next.length && current.every((value,i) => value === next[i]) ? current : next)
  }

  function applyFormat(command: string) {
    article.current?.focus()
    if (command.startsWith('h')) {
      document.execCommand('formatBlock', false, active.includes(command) ? 'p' : command)
    } else {
      document.execCommand(command)
    }
    refreshFormat()
  }

  async function transfer(action:'download'|'saveCopy') {
    if (operation) return
    setOperation(action)
    try {
      if (action==='download') {
        const source = editable && !file.blob && file.text!==undefined ? {...file,text:draft} : file
        await downloadFile(source,service)
      } else if (service?.saveCopy) {
        await service.saveCopy(file)
        toast('Copy saved.')
      }
    } catch {
      toast(action==='download'?'Download failed. Try again.':'Could not save a copy. Try again.')
    } finally {
      setOperation(undefined)
    }
  }

  return <section className="file-view" aria-label="File preview">
    <header className="file-toolbar">
      <div className="file-heading">
        <button title="Collapse or expand chat" aria-pressed={expanded} onClick={() => setExpanded(toggleChat())}>
          <Icon name="panel" size={22} />
        </button>
        <span title={file.name}>{fileTitle(file)}</span>
        {operation ? <small role="status">{operation==='download'?'Downloading…':'Saving copy…'}</small>
          : rawRtf && <small>Raw text</small>}
      </div>
      {editable && !raw && <div className="file-formats" role="toolbar" aria-label="Text formatting"
        onMouseDown={event => event.preventDefault()}>
        {formats.map(({ command, label, content }) => <button key={command} title={label} aria-label={label}
          aria-pressed={active.includes(command)} onClick={() => applyFormat(command)}>{content}</button>)}
        <Lens/>
      </div>}
      <div className="file-actions" aria-busy={!!operation}>
        {rawRtf && access.download && <button title="Download original file" aria-label="Download original file"
          disabled={!!operation} onClick={()=>transfer('download')}>
          <Icon name="download" size={19} />
        </button>}
        {showMenu && <button aria-expanded={!!menu} title="More" onClick={event => {
          readDraft()
          setMenu(menu ? null : event.currentTarget)
        }}>
          <Icon name="more" size={22} />
        </button>}
        <button title="Close file" onClick={close}><Icon name="close" size={20} /></button>
        <Lens/>
        {showMenu && menu && <Popover anchor={menu} close={() => setMenu(null)}>
          <div className="file-menu" onClick={() => setMenu(null)}>
            {markdown && <button onClick={() => setRaw(!raw)}>
              <Icon name="code" size={17} />{raw ? 'View preview' : 'View source'}
            </button>}
            {hasText && <button onClick={() => copyText(draft, toast)}><Icon name="copy" size={17} />Copy</button>}
            {!rawRtf && access.download && <button disabled={!!operation} onClick={()=>transfer('download')}><Icon name="download" size={17} />Download</button>}
            {markdown && access.download && <button onClick={() => window.print()}><Icon name="file" size={17} />Download as PDF</button>}
            {access.saveCopy && <button disabled={!!operation} onClick={()=>transfer('saveCopy')}><Icon name="copy" size={17} />Save a copy</button>}
            {canRemove && <button data-action="remove" onClick={remove}><Icon name="trash" size={17} />Delete</button>}
          </div>
        </Popover>}
      </div>
    </header>
    <div className="file-scroll">
      {markdown && <Markdown text={text} className="file-page" contentEditable={editable} suppressContentEditableWarning
        hidden={raw} ref={article} aria-label="Markdown content" spellCheck={false}
        onMouseUp={refreshFormat} onKeyUp={refreshFormat}
        onPaste={event => {
          event.preventDefault()
          document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
        }}
        onDrop={event => event.preventDefault()}
        onInput={() => {
          dirty.current = true
          refreshFormat()
        }}
        onBlur={() => {
          if (!editable || !dirty.current) return
          const next = readDraft()
          if (next !== draft) onEdit(next)
        }}
      />}
      {hasText && (!markdown || raw) && <div className="file-source">
        {draft.split(/\r?\n/).map((line, i) => <div key={i}>{line || ' '}</div>)}
      </div>}
      {image && <ImagePreview blob={image} name={file.name}/>}
      {!hasText && !image && <div className="file-unsupported">
        <FileCard file={file} />
        <p role="status">{loading?'Loading preview…':failed?'Could not load the preview.':'Preview is not available for this file type.'}</p>
        {failed && <button onClick={retry}>Retry preview</button>}
        {!loading && access.download && <button disabled={!!operation} onClick={()=>transfer('download')}>Download file</button>}
      </div>}
    </div>
  </section>
}

function ImagePreview({ blob,name }: { blob: Blob; name:string }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    const url = URL.createObjectURL(blob)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return <img className="file-image" src={src} alt={name} />
}

function toMarkdown(node: Node, index = 0): string {
  if (!(node instanceof HTMLElement)) return node.textContent ?? ''
  if (node instanceof HTMLTableElement) {
    const rows = Array.from(node.rows, row => Array.from(row.cells, cell =>
      toMarkdown(cell).trim().replace(/\n+/g, ' ').replaceAll('|', '\\|')
    ))
    rows.splice(1, 0, Array.from(node.querySelectorAll('th'), cell => cell.dataset.marker || '---'))
    return rows.map(row => '| ' + row.join(' | ') + ' |').join('\n')
  }
  // Count element siblings only; whitespace text nodes do not affect list numbers.
  let position = 0
  const inner = Array.from(node.childNodes, child =>
    toMarkdown(child, child instanceof Element ? position++ : 0)
  ).join('')
  switch (node.tagName) {
    case 'H1': case 'H2': case 'H3': case 'H4': case 'H5': case 'H6':
      return '#'.repeat(Number(node.tagName.slice(1))) + ' ' + inner + '\n\n'
    case 'P': case 'DIV': return inner + '\n\n'
    case 'OL': case 'UL':
      return node.parentElement?.tagName === 'LI'
        ? '\n' + inner.trimEnd().replace(/^/gm, '  ')
        : inner.trimEnd() + '\n\n'
    case 'BR': return '\n'
    case 'HR': return '---\n\n'
    case 'B': case 'STRONG': return '**' + inner + '**'
    case 'I': case 'EM': return '*' + inner + '*'
    case 'DEL': return '~~' + inner + '~~'
    case 'A': return '[' + inner + '](' + node.getAttribute('href') + ')'
    case 'PRE': return '```' + node.dataset.language + '\n' + node.textContent + '\n```\n\n'
    case 'CODE': return '`' + inner + '`'
    case 'BLOCKQUOTE': return inner.trim().replace(/^/gm, '> ') + '\n\n'
    case 'LI': {
      const list = node.parentElement
      const prefix = list instanceof HTMLOListElement
        ? list.start + index + '. '
        : '- '
      return prefix + inner + '\n'
    }
    default: return inner
  }
}
