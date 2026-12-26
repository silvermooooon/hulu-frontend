import { createElement, useMemo, type ComponentProps, type ReactNode } from 'react'
import './markdown.css'

const inlineToken = /(\`[^\`\n]+\`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w))/gi
const listMarker = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const heading = /^(#{1,6})\s+(.+)$/
const divider = /^(?:-{3,}|\*{3,}|_{3,})\s*$/

type MarkdownProps = Omit<ComponentProps<'div'>, 'children'> & { text: string }

export function Markdown({ text, className = '', ...props }: MarkdownProps) {
  const content = useMemo(() => blocks(text.replace(/\r\n?/g, '\n').split('\n')), [text])
  return <div className={`markdown ${className}`} {...props}>{content}</div>
}

function blocks(lines: string[]): ReactNode[] {
  const nodes: ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const key = i
    const line = lines[i++]
    if (!line.trim()) continue
    const title = line.match(heading)
    const item = line.match(listMarker)
    if (line.startsWith('```')) {
      const code = []
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++])
      i++
      nodes.push(
        <pre key={key} data-language={line.slice(3).trim()}><code>{highlight(code.join('\n'))}</code></pre>
      )
    } else if (title) {
      nodes.push(createElement('h' + title[1].length, { key }, inline(title[2])))
    } else if (line.startsWith('>')) {
      const quotes = [line.slice(1).trimStart()]
      while (lines[i]?.startsWith('>')) quotes.push(lines[i++].slice(1).trimStart())
      nodes.push(<blockquote key={key}>{blocks(quotes)}</blockquote>)
    } else if (item) {
      const list = renderList(lines, key, item)
      nodes.push(list.node)
      i = list.next
    } else if (divider.test(line)) {
      nodes.push(<hr key={key} />)
    } else if (startsTable(lines, key)) {
      const headers = cells(line)
      const markers = cells(lines[i++])
      const rows = []
      while (lines[i]?.includes('|')) rows.push(cells(lines[i++]))
      const alignments = markers.map(marker =>
        marker.endsWith(':') ? marker.startsWith(':') ? 'center' : 'right' : 'left'
      )
      nodes.push(
        <div key={key} className="markdown-table">
          <table>
            <thead><tr>{headers.map((header, column) =>
              <th key={column} scope="col" style={{ textAlign: alignments[column] }} data-marker={markers[column]}>
                {inline(header)}
              </th>
            )}</tr></thead>
            <tbody>{rows.map((row, index) => <tr key={index}>
              {alignments.map((textAlign, column) =>
                <td key={column} style={{ textAlign }}>{inline(row[column] ?? '')}</td>
              )}
            </tr>)}</tbody>
          </table>
        </div>
      )
    } else {
      const paragraph: ReactNode[] = [inline(line)]
      while (i < lines.length && lines[i].trim() && !/^(?:>|`{3})/.test(lines[i])
        && !heading.test(lines[i]) && !listMarker.test(lines[i]) && !divider.test(lines[i]) && !startsTable(lines, i)) {
        paragraph.push(<br key={i} />, inline(lines[i++]))
      }
      nodes.push(<p key={key}>{paragraph}</p>)
    }
  }
  return nodes
}

function cells(line: string) {
  return line.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/)
    .map(cell => cell.trim().replaceAll('\\|', '|'))
}

function startsTable(lines: string[], i: number) {
  if (!lines[i].includes('|') || !lines[i + 1]?.includes('|')) return false
  const markers = cells(lines[i + 1])
  return markers.every(marker => /^:?-+:?$/.test(marker)) && markers.length === cells(lines[i]).length
}

function renderList(lines: string[], key: number, first: RegExpMatchArray): { node: ReactNode; next: number } {
  const ordered = /^\d/.test(first[2])
  const items: ReactNode[][] = []
  let index = key
  while (index < lines.length) {
    const marker = lines[index].match(listMarker)
    if (!marker || marker[1].length < first[1].length) break
    if (marker[1].length > first[1].length) {
      const nested = renderList(lines, index, marker)
      items[items.length - 1].push(nested.node)
      index = nested.next
    } else {
      if (/^\d/.test(marker[2]) !== ordered) break
      items.push(inline(marker[3]))
      index++
    }
  }
  const content = items.map((item, i) => <li key={i}>{item}</li>)
  const node = ordered
    ? <ol key={key} start={parseInt(first[2], 10)}>{content}</ol>
    : <ul key={key}>{content}</ul>
  return { node, next: index }
}

function inline(text: string): ReactNode[] {
  return text.split(inlineToken).map((part, i) => {
    if (i % 2 === 0) return part
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    if (part.startsWith('[')) {
      const split = part.indexOf('](')
      return <a key={i} href={part.slice(split + 2, -1)} target="_blank" rel="noreferrer">
        {inline(part.slice(1, split))}
      </a>
    }
    if (part.startsWith('~~')) return <del key={i}>{inline(part.slice(2, -2))}</del>
    if (part[0] === part[1]) return <strong key={i}>{inline(part.slice(2, -2))}</strong>
    return <em key={i}>{inline(part.slice(1, -1))}</em>
  })
}

function highlight(code: string) {
  return code.split(/("[^"\n]*"|'[^'\n]*'|\b[a-zA-Z_]\w*(?=\())/).map((token, i) => {
    if (i % 2 === 0) return token
    const kind = /^["']/.test(token) ? 'string' : 'function'
    return <span key={i} className={`token-${kind}`}>{token}</span>
  })
}
