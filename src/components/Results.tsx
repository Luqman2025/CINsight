import { useState, useMemo, useRef, type RefObject } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleX, FileSearch, Pencil, SearchX } from 'lucide-react'
import { decoded, filterRows, type Filter } from '../services/results'
import { Actions, Tools } from './Tools'
import { Breakdown } from './Breakdown'
import type { BatchRow } from '../types'

type Correct = (line: number) => void
const pageSize = 50

function Entry({ row, correct }: { row: BatchRow, correct: Correct }) {
  const [open, setOpen] = useState(false)
  const invalid = row.errors.length > 0
  const duplicate = row.occurrences.length > 1
  const expandable = duplicate || row.entity !== 'Unknown'
  const identifier = <code>{row.identifier}</code>
  return <tbody role="rowgroup">
    <tr className="record" role="row">
      <td className="line" role="cell"><span className="lg:sr-only" aria-hidden="true">Line </span>{row.line}</td>
      <th scope="row" role="rowheader" className="identifier">
        {expandable ? <button aria-expanded={open} onClick={() => setOpen(!open)}
          aria-label={`Details for ${row.identifier}, line ${row.line}`} title="Show or hide identifier details">
          <ChevronDown/>{identifier}
        </button> : identifier}
        {duplicate && <span className="duplicate">Duplicate · {row.occurrences.length} entries</span>}
      </th>
      <td role="cell" className="status">{invalid ? <span className="invalid"><CircleX/>Invalid</span> :
        <span className="valid"><CircleCheck/>Valid</span>}</td>
      {Object.entries(decoded(row)).map(([label, value]) =>
        <td role="cell" key={label}><span aria-hidden="true" className="field-label">{label}</span>{value ?? '—'}</td>)}
    </tr>
    {invalid && <tr role="row"><td role="cell" colSpan={8} className="error-cell">
      <div className="errors">
        <ul>{row.errors.map(error => <li key={error}>{error}</li>)}</ul>
        <button className="link" onClick={() => correct(row.line)}><Pencil/>Edit line {row.line}</button>
      </div>
    </td></tr>}
    {open && <tr role="row"><td role="cell" colSpan={8} className="details">
      <div className="flex items-center justify-between">
        <strong>{row.entity === 'Company' ? 'CIN breakdown' : row.entity === 'LLP' ? 'LLPIN breakdown' : 'Details'}</strong>
        {!invalid && <button className="link" onClick={() => correct(row.line)}><Pencil/>Edit line {row.line}</button>}
      </div>
      <Breakdown row={row}/>
    </td></tr>}
  </tbody>
}

function Pages({ rows, correct }: { rows: BatchRow[], correct: Correct }) {
  const [start, setStart] = useState(0)
  const end = Math.min(start + pageSize, rows.length)
  const nav = useRef<HTMLTableElement>(null)
  function move(next: number) {
    setStart(next)
    nav.current?.scrollIntoView({ block: 'start' })
    nav.current?.focus({ preventScroll: true })
  }
  return <>
    <table ref={nav} role="table" tabIndex={-1} aria-label="Validation results by input line">
      <thead role="rowgroup"><tr role="row">{['Line','Identifier','Format','Entity','Listing','State','Year','Company type'].map(label =>
        <th role="columnheader" scope="col" key={label} aria-label={label === 'Year' ? 'Incorporation year' : label}>{label}</th>)}</tr></thead>
      {rows.slice(start, end).map(row => <Entry key={row.line} row={row} correct={correct}/>)}
    </table>
    {rows.length > pageSize && <nav aria-label="Result pages" className="pagination">
      <span>{start + 1}–{end} of {rows.length}</span>
      <button className="secondary" aria-label="Previous page" disabled={!start} onClick={() => move(start - pageSize)}><ChevronLeft/></button>
      <button className="secondary" aria-label="Next page" disabled={end === rows.length} onClick={() => move(end)}><ChevronRight/></button>
    </nav>}
  </>
}

function Browse({ rows, correct }: { rows: BatchRow[], correct: Correct }) {
  const [filter, setFilter] = useState<Filter>('All')
  const [query, setQuery] = useState('')
  const matches = useMemo(() => filterRows(rows, filter, query), [rows, filter, query])
  const invalid = useMemo(() => rows.reduce((n, row) => n + Number(row.errors.length > 0), 0), [rows])
  const clear = () => {
    setFilter('All')
    setQuery('')
    document.getElementById('results-search')?.focus()
  }
  return <>
    <div className="summary">
      <div>
        <h2 id="results-heading">Validation results</h2>
        <div role="status" className="counts">
          <span>{rows.length} total</span>
          <span className="valid"><CircleCheck/>{rows.length - invalid} valid</span>
          <span className="invalid"><CircleX/>{invalid} invalid</span>
        </div>
      </div>
      <Actions key={filter + query} rows={matches}/>
    </div>
    <Tools rows={matches} filter={filter} query={query} setFilter={setFilter} setQuery={setQuery}/>
    {matches.length ? <>
      {(filter !== 'All' || query) && <div className="match-count">{matches.length} of {rows.length} entries
        <button className="link" onClick={clear}>Reset filters</button></div>}
      <Pages key={filter + query} rows={matches} correct={correct}/>
    </> : <div className="empty">
      <SearchX/><h3>No matching identifiers</h3>
      <button className="link" onClick={clear}>Reset filters and search</button>
    </div>}
  </>
}

type Props = { rows: BatchRow[], correct: Correct, edited: boolean, section: RefObject<HTMLElement | null> }

export function Results({ rows, correct, section, edited }: Props) {
  return <section className="panel results" ref={section} tabIndex={-1} aria-labelledby="results-heading">
    {rows.length ? <Browse rows={rows} correct={correct}/> : <>
      <h2 id="results-heading" className="empty-title">Validation results</h2>
      <div className="empty" role="status">
        <FileSearch/>
        <h3>{edited ? 'Input changed' : 'Ready to check your identifiers'}</h3>
        <p className="help">{edited ? 'Select Validate again to refresh your results.' :
          'Enter or upload identifiers, then select Validate to see details and errors here.'}</p>
      </div>
    </>}
  </section>
}
