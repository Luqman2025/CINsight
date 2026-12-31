import { states, companyTypes } from '../data/codes'
import type { BatchRow, ValidationResult } from '../types'
import { cinParts, llpinParts, industryDigits, registrationDigits, prefixLetters, suffixDigits } from './segments'

function checkCin(identifier: string, currentYear: number): ValidationResult {
  const result: ValidationResult = { identifier, entity: 'Company', errors: [] }
  const { errors } = result
  if (identifier.length !== 21) {
    errors.push(`CIN requires 21 characters. Found ${identifier.length}.`)
    return result
  }

  const [, industry, state, year, type, registration] = cinParts(identifier)

  if (identifier[0] === 'L') result.listing = 'Listed'
  else if (identifier[0] === 'U') result.listing = 'Unlisted'
  else errors.push('Listing status (1) must be L or U.')

  if (!industryDigits.test(industry)) errors.push('Industry code (2–6) must be five digits.')
  if (!/^[A-Z]{2}$/.test(state)) errors.push('State code (7–8) must be two letters.')
  else if (!states[state]) errors.push(`Unknown state code “${state}” (7–8).`)
  else result.state = states[state]

  if (!/^\d{4}$/.test(year) || year === '0000') errors.push('Year (9–12) must be four digits and greater than zero.')
  else if (Number(year) > currentYear) errors.push(`Year ${year} (9–12) is in the future.`)
  else result.year = Number(year)

  if (!/^[A-Z]{3}$/.test(type)) errors.push('Company type (13–15) must be three letters.')
  else if (!companyTypes[type]) errors.push(`Unknown company type “${type}” (13–15).`)
  else result.companyType = companyTypes[type]

  if (!registrationDigits.test(registration)) errors.push('Registration number (16–21) must be six digits.')
  return result
}

function checkLlpin(identifier: string): ValidationResult {
  const errors: string[] = []
  if (identifier.length !== 8) errors.push(`LLPIN requires 8 characters. Found ${identifier.length}.`)
  const [prefix, , suffix] = llpinParts(identifier)
  if (!prefixLetters.test(prefix)) errors.push('LLPIN must start with three letters.')
  if (identifier[3] !== '-') errors.push('Use a hyphen at position 4.')
  if (!suffixDigits.test(suffix)) {
    errors.push('LLPIN must end with four digits.')
  }
  return { identifier, entity: 'LLP', errors }
}

export function validateIdentifier(input: string, currentYear: number): ValidationResult {
  const identifier = input.trim().replace(/[a-z]/g, letter => letter.toUpperCase())
  let result: ValidationResult
  if (identifier.length === 21 || /^[LU]\d{4}/.test(identifier)) {
    result = checkCin(identifier, currentYear)
  } else if (identifier.length === 8 || /^.{0,5}-/.test(identifier) || /^[A-Z]{3}\d/.test(identifier)) {
    result = checkLlpin(identifier)
  } else if (/^[LU]\d/.test(identifier) || identifier.length >= 16) {
    result = checkCin(identifier, currentYear)
  } else {
    result = { identifier, entity: 'Unknown', errors: ['Expected a 21-character CIN or an LLPIN like AAA-1234.'] }
  }
  if (/\s/.test(identifier)) result.errors.unshift('Remove internal whitespace.')
  return result
}

export function validateBatch(input: string, currentYear: number): BatchRow[] {
  const rows: BatchRow[] = []
  const groups = new Map<string, number[]>()
  input.split(/\r\n?|\n/).forEach((value, index) => {
    if (!value.trim()) return
    const result = validateIdentifier(value, currentYear)
    const occurrences = groups.get(result.identifier) ?? []
    occurrences.push(index + 1)
    groups.set(result.identifier, occurrences)
    rows.push({ line: index + 1, original: value, occurrences, ...result })
  })
  return rows
}
