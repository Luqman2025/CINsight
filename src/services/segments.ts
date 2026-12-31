import type { ValidationResult } from '../types'

export function cinParts(id: string) {
  return [id.slice(0, 1), id.slice(1, 6), id.slice(6, 8), id.slice(8, 12),
    id.slice(12, 15), id.slice(15)] as const
}

export function llpinParts(id: string) {
  const dash = id.indexOf('-')
  const missing = dash < 0 && /^[A-Z]{3}\d{4}$/.test(id)
  const split = dash < 0 ? 3 : dash
  return [id.slice(0, split), missing ? '' : id.slice(split, split + 1),
    id.slice(missing ? split : split + 1)] as const
}

export const industryDigits = /^\d{5}$/
export const registrationDigits = /^\d{6}$/
export const prefixLetters = /^[A-Z]{3}$/
export const suffixDigits = /^\d{4}$/

export function breakdown(row: ValidationResult) {
  const id = row.identifier
  if (row.entity === 'Unknown') return []
  if (row.entity === 'LLP') {
    const [prefix, dash, number] = llpinParts(id)
    return [
      { name: 'Prefix', value: prefix, valid: prefixLetters.test(prefix), hint: 'Three letters identify the series.' },
      { name: 'Separator', value: dash, valid: dash === '-' && prefix.length === 3, hint: 'A hyphen belongs in position 4.' },
      { name: 'Number', value: number, valid: suffixDigits.test(number), hint: 'Four digits within the series.' },
    ]
  }
  const [listing, industry, state, year, type, registration] = cinParts(id)
  const aligned = id.length === 21
  return [
    { name: 'Listing', value: listing, valid: aligned ? !!row.listing : /^[LU]$/.test(listing), hint: row.listing ?? 'L for listed, U for unlisted.' },
    { name: 'Industry', value: industry, valid: industryDigits.test(industry), hint: 'Five-digit business activity code.' },
    { name: 'State', value: state, valid: aligned ? !!row.state : /^[A-Z]{2}$/.test(state), hint: row.state ?? 'Two-letter registration state code.' },
    { name: 'Year', value: year, valid: aligned ? !!row.year : /^\d{4}$/.test(year), hint: 'Four-digit year of incorporation.' },
    { name: 'Company type', value: type, valid: aligned ? !!row.companyType : /^[A-Z]{3}$/.test(type), hint: row.companyType ?? 'Three-letter company classification.' },
    { name: 'Registration', value: registration, valid: registrationDigits.test(registration), hint: 'Six-digit registration number.' },
  ]
}
