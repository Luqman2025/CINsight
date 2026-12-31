import { describe, expect, it } from 'vitest'
import { validateBatch, validateIdentifier } from '../src/services/validation'

const check = (id: string) => validateIdentifier(id, 2026)
const cin = 'U74140DL2020PTC123456'

describe('CIN', () => {
  it('decodes the MCA example after normalization', () => {
    expect(check('  ' + cin.toLowerCase() + '\t')).toEqual({
      identifier: cin, entity: 'Company', listing: 'Unlisted', state: 'Delhi',
      year: 2020, companyType: 'Private limited', errors: [],
    })
  })

  it('accepts listed companies, the current year and leading zeros', () => {
    expect(check('L00123MH2026PLC000001')).toMatchObject({
      listing: 'Listed', state: 'Maharashtra', year: 2026, companyType: 'Public limited', errors: [],
    })
  })

  it.each([
    ['U', 'X', 'Listing'], ['74140', '1234A', 'Industry'], ['DL', 'ZZ', 'Unknown state'],
    ['DL', 'D1', 'State code'], ['2020', '20X0', 'Year'], ['2020', '2027', 'future'],
    ['2020', '0000', 'Year'], ['PTC', 'XYZ', 'Unknown company'], ['PTC', 'P2C', 'Company type'],
    ['123456', '12345!', 'Registration'],
  ])('rejects %s replaced with %s', (from, to, error) => {
    expect(check(cin.replace(from, to)).errors).toEqual([expect.stringContaining(error)])
  })

  it('reports all six segment issues together', () => {
    expect(check('X1A345ZZ2030XYZ12345A').errors).toHaveLength(6)
  })

  it.each([cin.slice(1), cin + '0', 'U74140DL'])('rejects wrong length %s without shifted details', id => {
    expect(check(id).errors[0]).toContain('21 characters')
    expect(check(id).state).toBeUndefined()
  })

  it.each(['CT CG', 'OR OD', 'TG TS', 'UR UT'])('accepts both variants of %s', codes => {
    const results = codes.split(' ').map(code => check(cin.replace('DL', code)))
    expect(results[0]?.state).toBeTruthy()
    expect(results[0]?.state).toBe(results[1]?.state)
  })

  it.each(['DD','DN','AN','LD','PY','SK','JK'])('recognizes %s', code => {
    expect(check(cin.replace('DL', code)).errors).toEqual([])
  })

  it.each(['GAT','GAP','ULL','ULT','NPL','FTC','FLC','OPC','GOI','SGC'])('recognizes %s', code => {
    expect(check(cin.replace('PTC', code)).companyType).toBeTruthy()
  })
})

describe('LLPIN and malformed input', () => {
  it('does not infer company details', () => {
    expect(check(' aaa-0001 ')).toEqual({ identifier: 'AAA-0001', entity: 'LLP', errors: [] })
  })
  it.each([
    ['A12-1234','three letters'], ['ABC1234','hyphen'], ['AAA–1234','hyphen'],
    ['AAA-12345','8 characters'], ['AAA-1 34','whitespace'], ['ABC-123X','four digits'],
    ['Aß-1234','three letters'], ['AAA-١٢٣٤','four digits'], ['','Expected'], ['?!','Expected'],
    ['AAA-1234 BBB-5678','whitespace'],
  ])('rejects "%s"', (id, message) => {
    expect(check(id).errors.join(' ')).toContain(message)
  })
})

describe('batch validation', () => {
  it('preserves duplicates, order and source lines across mixed newlines', () => {
    const rows = validateBatch(' \r\nabc-1234\r' + cin + '\n\nABC-1234', 2026)
    expect(rows.map(r => [r.line, r.identifier])).toEqual([[2,'ABC-1234'],[3,cin],[5,'ABC-1234']])
  })
  it('skips blank input', () => expect(validateBatch(' \t\n ', 2026)).toEqual([]))
  it('processes a large batch without dropping entries', () => {
    const rows = validateBatch((cin + '\nBAD\n').repeat(10000), 2026)
    expect(rows).toHaveLength(20000)
    expect(rows.filter(row => row.errors.length)).toHaveLength(10000)
    expect(rows.at(-1)?.line).toBe(20000)
  })
})
