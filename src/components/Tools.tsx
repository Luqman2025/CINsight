import { useRef, useState } from 'react'
import { ChevronDown, Copy, Download, FileSpreadsheet, FileText, Search } from 'lucide-react'
import { download } from '../services/files'
import { filters, invalidText, type Filter } from '../services/results'
import type { BatchRow } from '../types'

type Props = {
  rows: BatchRow[]
  query: string
  setQuery: (value: string) => void
  filter: Filter
  setFilter: (value: Filter) => void
}

export function Actions({ rows }: { rows: BatchRow[] }) {
  const [message, setMessage] = useState('')
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const count = rows.reduce((n, row) => n + Number(row.errors.length > 0), 0)

  async function copy() {
    setFailed(false)
    try {
      await navigator.clipboard.writeText(invalidText(rows))
      setMessage(`Copied ${count} invalid ${count === 1 ? 'identifier' : 'identifiers'}.`)
    } catch {
      setFailed(true)
      setMessage('Copy failed. Allow clipboard access in your browser and try again.')
    }
  }

  async function save(format: 'csv' | 'xlsx') {
    setOpen(false)
    trigger.current?.focus()
    setBusy(true)
    setFailed(false)
    setMessage('Preparing download…')
    try {
      await download(rows, format)
      setMessage(`Download requested for ${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}.`)
    } catch (error) {
      setFailed(true)
      setMessage(error instanceof Error ? error.message : 'Export failed. Try a smaller batch.')
    } finally { setBusy(false) }
  }

  return <div className="actions">
    <div className="flex gap-2">
      <button className="secondary" disabled={!count || busy} onClick={copy}><Copy/>Copy invalid ({count})</button>
      <div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
        onKeyDown={e => {
          if (e.key === 'Escape') { setOpen(false); trigger.current?.focus() }
        }}>
        <button ref={trigger} className="export" aria-expanded={open} disabled={!rows.length}
          aria-disabled={busy || !rows.length} onClick={() => !busy && setOpen(!open)}>
          <Download/>Export<ChevronDown/>
        </button>
        {open && <div className="choices">
          <p className="help">{rows.length === 1 ? '1 matching entry' : `All ${rows.length} matching entries`}</p>
          <button onClick={() => save('xlsx')}><FileSpreadsheet/>Excel (.xlsx)</button>
          <button onClick={() => save('csv')}><FileText/>CSV (.csv)</button>
        </div>}
      </div>
    </div>
    <p role="status" className={failed ? 'problem' : 'help'}>{message}</p>
  </div>
}

export function Tools({ rows, query, setQuery, filter, setFilter }: Props) {
  return <div className="tools">
    <div className="filters" role="group" aria-label="Filter results">
      {filters.map(label => <button key={label} aria-pressed={filter === label}
        onClick={() => setFilter(label)}>{label}</button>)}
    </div>
    <label className="search">
      <Search/>
      <input id="results-search" type="search" aria-label="Search by identifier, state, year or company type"
        placeholder="Identifier, state, year or type" value={query} onChange={e => setQuery(e.target.value)}/>
    </label>
    <span className="sr-only" role="status">{rows.length} matching results</span>
  </div>
}
