import Papa from 'papaparse'
import type { BatchRow } from '../types'
import { decoded } from './results'
import { cinParts } from './segments'

const columns = ['Line', 'Original identifier', 'Normalized identifier', 'Format', 'Entity', 'Listing',
  'State', 'Incorporation year', 'Company type', 'Industry code', 'Registration number',
  'Occurrences', 'Duplicate group (first line)', 'Errors']

function values(row: BatchRow) {
  const parts = row.entity === 'Company' && row.identifier.length === 21 ? cinParts(row.identifier) : undefined
  return [row.line, row.original, row.identifier, row.errors.length ? 'Invalid' : 'Valid',
    ...Object.values(decoded(row)), parts?.[1], parts?.[5], row.occurrences.length,
    row.occurrences.length > 1 ? row.occurrences[0] : '', row.errors.join(' | ')]
    .map(value => value ?? '')
}

export function csvText(rows: BatchRow[]) {
  return '\uFEFF' + Papa.unparse([columns, ...rows.map(values)], {
    quotes: true, escapeFormulae: /^(?:[\t\r\n]|[\s\u0000-\u001f\u200B]*[=+@\-＝＋＠－])/,
  })
}

export async function workbook(rows: BatchRow[]) {
  const { default: Excel } = await import('exceljs')
  const book = new Excel.Workbook()
  const sheet = book.addWorksheet('Results', { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] })
  const widths = [9, 30, 30, 12, 13, 19, 27, 21, 35, 17, 24, 16, 30, 64]
  sheet.columns = columns.map((header, i) => ({ header, width: widths[i] }))
  sheet.autoFilter = 'A1:N1'
  const header = sheet.getRow(1)
  header.height = 25
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF007B76' } }
  for (const row of rows) {
    const cells = values(row)
    if (cells.some(value => typeof value === 'string' && value.length > 32767)) {
      throw Error('A cell exceeds Excel’s text limit. Use CSV instead.')
    }
    // Only literal strings and numbers are written, never formula objects.
    const record = sheet.addRow(cells)
    record.alignment = { vertical: 'middle', wrapText: true }
    record.getCell(4).font = { bold: true, color: { argb: row.errors.length ? 'FFBE123C' : 'FF047857' } }
  }
  return book.xlsx.writeBuffer()
}

export async function exportBlob(rows: BatchRow[], format: 'csv' | 'xlsx') {
  return format === 'csv' ? new Blob([csvText(rows)], { type: 'text/csv;charset=utf-8' })
    : new Blob([await workbook(rows)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}
