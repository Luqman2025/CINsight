import { useState, type RefObject } from 'react'
import { ArrowRight, FileText, Trash2, ShieldCheck } from 'lucide-react'
import { Upload } from './Upload'

const sample = `U74140DL2020PTC123456
AAA-0001
L17110MH1973PLC019786
U62010ZZ2022PTC123456
ABC-12X4`

type Props = {
  value: string
  field: RefObject<HTMLTextAreaElement | null>
  onEdit: (input: string) => void
  onValidate: () => void
}

export function Editor({ field, value, onEdit, onValidate }: Props) {
  const [top, setTop] = useState(0)
  const lines = value.split('\n')
  const count = lines.filter(line => line.trim()).length
  function replace(input: string) {
    onEdit(input)
    setTop(0)
    requestAnimationFrame(() => {
      if (!field.current) return
      field.current.focus()
      field.current.setSelectionRange(0, 0)
      field.current.scrollTop = 0
    })
  }
  return <section className="panel editor" aria-labelledby="input-title">
    <div className="flex items-center justify-between flex-wrap gap-x-2 mb-3">
      <h2 id="input-title"><label htmlFor="identifiers">Identifiers</label></h2>
      <button className="link" onClick={() => replace(count ? value.trimEnd() + '\n' + sample : sample)}>
        <FileText/>{count ? 'Append sample' : 'Load sample'}
      </button>
    </div>
    <div className="input-grid">
      <div className="sheet">
        <div aria-hidden="true" className="gutter">
          <div style={{transform: 'translateY(-' + top % 28 + 'px)'}}>
            {Array.from({length: 7}, (_, i) => Math.floor(top / 28) + i + 1).map(n =>
              n <= Math.max(5, lines.length) && <div key={n}>{n}</div>)}
          </div>
        </div>
        <textarea ref={field} id="identifiers" wrap="off" spellCheck={false} autoCorrect="off" autoCapitalize="characters"
          rows={5} value={value} aria-describedby="entry-hint" placeholder={'U74140DL2020PTC123456\nAAA-1234'}
          onScroll={event => setTop(event.currentTarget.scrollTop)}
          onChange={event => onEdit(event.target.value)}/>
      </div>
      <Upload onAccept={replace} hasInput={!!count}/>
    </div>
    <div className="editor-footer">
      <div className="help flex flex-wrap items-center gap-x-3">
        <span id="entry-hint">One identifier per line</span>
        <span role="status">{count > 0 && count.toLocaleString() + (count === 1 ? ' entry' : ' entries')}</span>
      </div>
      <div className="flex gap-3">
        <button className="plain" disabled={!value} onClick={() => replace('')}><Trash2/>Clear</button>
        <button className="primary grow" disabled={!count} onClick={onValidate}>Validate <ArrowRight/></button>
      </div>
    </div>
    <span className="sm:hidden help flex gap-1.5 mt-3 items-center"><ShieldCheck/>Processed on this device</span>
  </section>
}
