import { useEffect, useMemo, useRef, useState } from 'react'
import { CloudUpload, CircleAlert, LoaderCircle } from 'lucide-react'
import { extract, suggestColumn, type Table } from '../services/importFile'
import { importTable } from '../services/files'

type PreviewProps = { rows: Table, name: string, onAccept: (value: string) => void, onCancel: () => void }

function Preview({ rows, name, onAccept, onCancel }: PreviewProps) {
  const [choice, setChoice] = useState(() => suggestColumn(rows))
  const width = useMemo(() => rows.reduce((n, row) => Math.max(n, row.length), 0), [rows])
  const selection = useMemo(() => {
    try { return extract(rows, choice.column, choice.header) }
    catch (error) { return error instanceof Error ? error.message : 'Select another column.' }
  }, [choice, rows])
  return <div className="space-y-4 text-sm">
    <p className="break-all text-muted">{name}{/\.xlsx$/i.test(name) && ' · First worksheet'}</p>
    <div className="flex flex-wrap gap-3 items-center">
      <label className="min-w-0 w-full font-medium">Identifier column
        <select className="block bg-white border border-slate-300 rounded-lg p-2 mt-1 max-w-full"
          value={choice.column} onChange={e => setChoice({...choice, column: Number(e.target.value)})}>
          {Array.from({length: width}, (_, i) => <option value={i} key={i}>
            {i + 1} · {rows[0]?.[i]?.slice(0, 50) || '(blank)'}
          </option>)}
        </select>
      </label>
      <label className="flex gap-2 items-center min-h-10"><input type="checkbox" checked={choice.header}
        onChange={e => setChoice({...choice, header: e.target.checked})}/>First row is a header</label>
    </div>
    {typeof selection === 'string' ? <p role="alert" className="text-rose-800">{selection}</p> :
      <div aria-live="polite"><p>Preview · {selection.preview.length} of {selection.count} entries</p>
        <pre className="overflow-auto max-h-36 bg-slate-50 rounded-md p-3 mt-2 leading-6">{selection.preview.join('\n')}</pre></div>}
    <div className="flex gap-2 flex-wrap justify-end">
      <button className="secondary" onClick={onCancel}>Cancel</button>
      <button className="primary" disabled={typeof selection === 'string'}
        onClick={() => typeof selection !== 'string' && onAccept(selection.text)}>Use identifiers</button>
    </div>
  </div>
}

export function Upload({ onAccept, hasInput }: { onAccept: (text: string) => void, hasInput: boolean }) {
  const field = useRef<HTMLInputElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<{ rows: Table, name: string }>()
  useEffect(() => {
    if (preview) modal.current?.showModal()
  }, [preview])
  async function load(files: FileList | null) {
    if (busy || !files?.length) return
    setPreview(undefined)
    if (files.length !== 1) return setError('Choose one file at a time.')
    setError('')
    setBusy(true)
    try {
      const file = files[0]!
      setPreview({ name: file.name, rows: await importTable(file) })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the file.')
    } finally { setBusy(false) }
  }
  return <div className="upload">
    <input hidden type="file" ref={field} accept=".xlsx,.csv,.txt"
      onChange={e => { load(e.target.files); e.target.value = '' }}/>
    <button className={'drop' + (dragging ? ' dragging' : '')} type="button" disabled={busy} onClick={() => field.current?.click()}
      onDragLeave={() => setDragging(false)}
      onDragOver={e => { e.preventDefault(); setDragging(true) }}
      onDrop={e => { e.preventDefault(); setDragging(false); load(e.dataTransfer.files) }}>
      {busy ? <LoaderCircle className="motion-safe:animate-spin"/> : <CloudUpload/>}
      <span role="status">{busy ? 'Reading file…' : dragging ? 'Drop file here' :
        <><strong>Choose a file</strong><span className="hidden sm:inline"> or drag it here</span></>}</span>
      <span className="help">XLSX, CSV or TXT · Up to 5 MiB</span>
    </button>
    {error && <p role="alert" className="problem"><CircleAlert/>{error}</p>}
    <dialog ref={modal} aria-labelledby="preview-title" onClose={() => setPreview(undefined)}>
      <h2 id="preview-title" className="mb-2">Review import</h2>
      {hasInput && <p className="mb-3 text-sm text-amber-900">Importing will replace the current identifiers.</p>}
      {preview && <Preview {...preview} onAccept={text => { modal.current?.close(); onAccept(text) }}
        onCancel={() => modal.current?.close()}/>}
    </dialog>
  </div>
}
