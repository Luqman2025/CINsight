import type { BatchRow } from '../types'
import { breakdown } from '../services/segments'

export function Breakdown({ row }: { row: BatchRow }) {
  const parts = breakdown(row)
  return <>
    {row.occurrences.length > 1 && <p className="max-h-24 overflow-auto my-2 text-sm">
      Duplicate on lines {row.occurrences.join(', ')}
    </p>}
    {row.entity === 'Company' && row.identifier.length !== 21 &&
      <p className="help my-2">Positions are estimates until the CIN has 21 characters.</p>}
    {!!parts.length && <dl className={'parts ' + (row.entity === 'LLP' ? 'llp' : '')}>
      {parts.map(part => <div key={part.name} className={part.valid ? '' : 'issue'}>
        <dt>{part.name}{!part.valid && ' · Invalid'}</dt>
        <dd><code>{part.value || 'Missing'}</code>{part.hint}</dd>
      </div>)}
    </dl>}
  </>
}
