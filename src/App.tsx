import { useRef, useState } from 'react'
import { BookOpen, ShieldCheck, X } from 'lucide-react'
import { Editor } from './components/Editor'
import { Results } from './components/Results'
import { Breakdown } from './components/Breakdown'
import { validateBatch } from './services/validation'
import type { BatchRow } from './types'

function Header() {
  const guide = useRef<HTMLDialogElement>(null)
  return <header className="border-b border-line bg-white">
    <div className="wrap flex items-center justify-between h-16">
      <div className="flex items-center text-[22px] font-bold tracking-tight">
        <svg aria-hidden="true" viewBox="0 0 36 36" className="size-9 mr-2">
          <rect width="36" height="36" rx="10" fill="currentColor" className="text-brand"/>
          <path d="M24 9H12a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h12" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"/>
          <path d="m15 17 4 4 9-9" stroke="#99f6e4" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        CIN<span className="text-brand">sight</span>
      </div>
      <div className="flex items-center gap-5 text-muted text-[13px]">
        <span className="hidden sm:flex items-center gap-2"><ShieldCheck className="text-brand"/>Processed on this device</span>
        <span className="hidden sm:block h-5 border-l border-line"/>
        <button className="link" onClick={() => guide.current?.showModal()}><BookOpen/>Format guide</button>
      </div>
    </div>
    <dialog ref={guide} className="guide" aria-labelledby="guide-title">
      <div className="flex items-center justify-between">
        <h2 id="guide-title">Format guide</h2>
        <button aria-label="Close guide" onClick={() => guide.current?.close()}><X/></button>
      </div>
      <p className="help">Use one identifier per line. Lowercase letters and surrounding spaces are accepted.</p>
      {validateBatch('U74140DL2020PTC123456\nAAA-1234', new Date().getFullYear()).map(row =>
        <div key={row.line} className="mt-5">
          <h3 className="font-semibold">{row.entity === 'Company' ? 'CIN · Company' : 'LLPIN · Limited liability partnership'}</h3>
          <code>{row.identifier}</code>
          <Breakdown row={row}/>
        </div>)}
    </dialog>
  </header>
}

export default function App() {
  const editor = useRef<HTMLTextAreaElement>(null)
  const results = useRef<HTMLElement>(null)
  const [input, setInput] = useState('')
  const [rows, setRows] = useState<BatchRow[]>([])
  const [edited, setEdited] = useState(false)

  function edit(value: string) {
    setInput(value)
    setEdited(Boolean(value.trim() && (edited || rows.length)))
    setRows([])
  }

  function validate() {
    setRows(validateBatch(input, new Date().getFullYear()))
    setEdited(false)
    requestAnimationFrame(() => {
      results.current?.focus({ preventScroll: true })
      results.current?.scrollIntoView({ block: 'start' })
    })
  }

  function correct(line: number) {
    const field = editor.current
    if (!field) return
    const lines = field.value.split('\n')
    const offset = lines.slice(0, line - 1).join('\n').length + Number(line > 1)
    field.focus()
    field.setSelectionRange(offset, offset + (lines[line - 1]?.length ?? 0))
    field.scrollTop = Math.max(0, line - 3) * parseFloat(getComputedStyle(field).lineHeight)
    field.scrollIntoView({ block: 'center' })
  }

  return <>
    <Header/>
    <main className="wrap pb-14">
      <div className="intro">
        <h1>CIN &amp; LLPIN Checker</h1>
        <p>Check identifier formats and decode company details. This does not confirm MCA registration.</p>
      </div>
      <Editor field={editor} value={input} onEdit={edit} onValidate={validate}/>
      <Results section={results} rows={rows} edited={edited} correct={correct}/>
    </main>
  </>
}
