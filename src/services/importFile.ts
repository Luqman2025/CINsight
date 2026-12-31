import Papa from 'papaparse'

const maxRows = 50000
const maxColumns = 100
export type Table = string[][]

export function checkFile(file: Pick<File, 'name' | 'size'>) {
  if (!/\.(xlsx|csv|txt)$/i.test(file.name)) throw Error('Choose an Excel (.xlsx), CSV or TXT file.')
  if (!file.size) throw Error('The file is empty.')
  if (file.size > 5 * 1024 * 1024) throw Error('Choose a file up to 5 MiB.')
}

function checkSize(rows: number, cols: number) {
  if (rows > maxRows || cols > maxColumns) throw Error('Limit the file to 50,000 rows and 100 columns.')
}

export function parseText(text: string, csv: boolean): Table {
  if (text.includes('\0')) throw Error('Use a UTF-8 text file.')
  const rows: Table = []
  if (!csv) {
    for (const line of text.matchAll(/([^\r\n]*)(?:\r\n?|\n|$)/g)) {
      if (!line[0]) break
      checkSize(rows.length + 1, 1)
      rows.push([line[1]!])
    }
    return rows
  }
  Papa.parse<string[]>(text, {
    delimitersToGuess: [',', ';', '\t'],
    step({ data, errors }) {
      if (errors.some(e => e.code !== 'UndetectableDelimiter')) throw Error('Malformed CSV. Check the quotes and separators.')
      if (rows.length === maxRows && data.length === 1 && !data[0]) return
      checkSize(rows.length + 1, data.length)
      rows.push(data)
    },
  })
  return rows
}

async function readExcel(buffer: ArrayBuffer): Promise<Table> {
  const { default: Excel } = await import('exceljs')
  const book = new Excel.Workbook()
  try {
    await book.xlsx.load(buffer)
  } catch {
    throw Error('Cannot read this workbook. Use a valid, unencrypted .xlsx file.')
  }
  const sheet = book.worksheets[0]
  if (!sheet) throw Error('Workbook has no sheets.')
  checkSize(sheet.rowCount, sheet.columnCount)
  const rows: Table = Array.from({ length: sheet.rowCount }, () => [])
  sheet.eachRow((row, n) => {
    row.eachCell((cell, i) => {
      rows[n - 1]![i - 1] = cell.formula ? '=' + cell.formula : cell.text
    })
  })
  return rows
}

export async function readFile(file: File) {
  checkFile(file)
  const buffer = await file.arrayBuffer()
  const rows = /\.xlsx$/i.test(file.name) ? await readExcel(buffer)
    : parseText(new TextDecoder('utf-8', { fatal: true }).decode(buffer), /\.csv$/i.test(file.name))
  while (rows.length && !rows.at(-1)?.some(cell => cell.trim())) rows.pop()
  if (!rows.length) throw Error('No data found in this file.')
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0)
  checkSize(rows.length, width)
  return rows
}

export function suggestColumn(rows: Table) {
  const column = rows[0]?.findIndex(value => /^(?:cin|llpin|cin\s*\/\s*llpin|id|(?:original |normalized )?identifier)$/i.test(value?.trim())) ?? -1
  return { column: Math.max(0, column), header: column >= 0 }
}

export function extract(rows: Table, column: number, header: boolean) {
  const values = rows.slice(header ? 1 : 0).map(row => row[column] ?? '')
  if (values.some(text => /[\r\n]/.test(text))) throw Error('Use one identifier per cell. Remove line breaks in this column.')
  const entries = values.filter(value => value.trim())
  if (!entries.length) throw Error('No identifiers in this selection.')
  return { text: values.join('\n'), preview: entries.slice(0, 5), count: entries.length }
}
