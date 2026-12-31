import type { BatchRow } from '../types'

export const filters = ['All', 'Valid', 'Invalid', 'Companies', 'LLPs'] as const
export type Filter = typeof filters[number]

export function filterRows(rows: BatchRow[], filter: Filter, search: string) {
  const term = search.trim().toLowerCase()
  return rows.filter(row => {
    if (filter === 'Valid' && row.errors.length) return false
    if (filter === 'Invalid' && !row.errors.length) return false
    if (filter === 'Companies' && row.entity !== 'Company') return false
    if (filter === 'LLPs' && row.entity !== 'LLP') return false
    return !term || [row.identifier, row.state, row.year, row.companyType]
      .some(value => value?.toString().toLowerCase().includes(term))
  })
}

export function invalidText(rows: BatchRow[]) {
  return rows.filter(row => row.errors.length).map(row => row.original).join('\n')
}

export function decoded(row: BatchRow) {
  const llp = row.entity === 'LLP'
  return {
    Entity: row.entity,
    Listing: llp ? 'Not applicable' : row.listing,
    State: llp ? 'Not encoded' : row.state,
    'Incorporation year': llp ? 'Not encoded' : row.year,
    'Company type': llp ? 'Not applicable' : row.companyType,
  }
}
