import { expect, it, describe } from 'vitest'
import Excel from 'exceljs'
import { validateBatch } from '../src/services/validation'
import { breakdown } from '../src/services/segments'
import { filterRows, invalidText } from '../src/services/results'
import { checkFile, extract, parseText, readFile, suggestColumn } from '../src/services/importFile'
import { csvText, workbook } from '../src/services/exportFile'

const rows = validateBatch(' aaa-0001 \n\nAAA-0001\nU74140DL2020PTC123456\nabc-1x34\nABC-1X34\nU12345ZZ2000PLC123456', 2026)

describe('result tools', () => {
  it('groups valid and invalid duplicates without losing originals or creating errors', () => {
    expect(rows[0]).toMatchObject({original: ' aaa-0001 ', occurrences: [1,3], errors: []})
    expect(rows[1]?.occurrences).toBe(rows[0]?.occurrences)
    expect(rows[3]?.occurrences).toEqual([5,6])
    expect(rows[3]?.errors).toHaveLength(1)
  })
  it.each([['All', 6], ['Companies', 2], ['LLPs', 4], ['Valid', 3], ['Invalid', 3]] as const)(
    'filters %s', (filter, count) => expect(filterRows(rows, filter, '')).toHaveLength(count))
  it.each([' delHI ', '2020', 'PRIVATE', '74140dl'])('searches %s', query => {
    expect(filterRows(rows, 'Valid', query)).toEqual([rows[2]])
  })
  it('copies only matching invalid originals in order', () => {
    expect(invalidText(filterRows(rows, 'LLPs', ''))).toBe('abc-1x34\nABC-1X34')
  })
  it('marks errors on the corresponding parts', () => {
    expect(breakdown(rows[2]!).map(x => x.value)).toEqual(['U','74140','DL','2020','PTC','123456'])
    expect(breakdown(rows[5]!).filter(x => !x.valid).map(x => x.name)).toEqual(['State'])
    expect(breakdown(rows[3]!).map(x => x.valid)).toEqual([true,true,false])
    expect(breakdown(validateBatch('ABC1234', 2026)[0]!).map(x => x.valid)).toEqual([true,false,true])
  })
})

describe('file import', () => {
  it('finds headers, supports quoted commas, blank rows and alternate columns', async () => {
    const data = await readFile(new File(['Name,Identifier\r\n"A, B",aaa-0001\r\n,\r\nC,ABC-1234'], 'test.CSV'))
    expect(suggestColumn(data)).toEqual({column: 1, header: true})
    expect(extract(data,1,true)).toMatchObject({text:'aaa-0001\n\nABC-1234',count:2})
    expect(extract(data,0,false).preview).toEqual(['Name','A, B','C'])
  })
  it('keeps TXT lines literal and bounds preview', () => {
    const data = parseText('id,1\r2\n3\n4\n5\n6', false)
    expect(extract(data,0,false).preview).toEqual(['id,1','2','3','4','5'])
  })
  it.each([['a.txt',0],['a.csv',5242881],['a.exe',2]] as const)('rejects %s', (name,size) => {
    expect(() => checkFile({name,size})).toThrow()
  })
  it.each([['x.csv','"unclosed'],['x.xlsx','corrupt'],['x.txt','  \n '],['x.csv','a,'.repeat(101)]])(
    'rejects unusable %s data', async (name, data) => {
      await expect(readFile(new File([data],name))).rejects.toThrow()
    })
  it('rejects empty and multiline selections', () => {
    expect(() => extract([['ID']],0,true)).toThrow()
    expect(() => extract([['A\nB']],0,false)).toThrow()
  })
  it('rejects excessive row counts during parsing', () => {
    expect(() => parseText('line\n'.repeat(50001), false)).toThrow('50,000')
  })
  it('supports single-column CSV and semicolon-separated fields', () => {
    expect(parseText('AAA-0001\nABC-1234', true)).toEqual([['AAA-0001'], ['ABC-1234']])
    expect(parseText('Name;Code\nA;ABC-1234', true)[1]).toEqual(['A','ABC-1234'])
  })
})

describe('file export', () => {
  it.each(['=1+1', ' +1', '-1', '@formula', '\t=1', '＝1'])('protects CSV cells starting with %s', input => {
    const output = parseText(csvText(validateBatch(input,2026)),true)
    expect(output[1]?.[1]).toBe("'" + input)
  })
  it('exports all matching lines with decoded values, errors and duplicate groups', () => {
    const data = parseText(csvText(rows),true)
    expect(data).toHaveLength(7)
    expect(data[1]).toContain('Not encoded')
    expect(data[2]?.slice(11,13)).toEqual(['2','1'])
    expect(data[3]).toContain('Delhi')
    expect(data[4]?.at(-1)).toContain('four digits')
  })
  it('round trips Excel with literal strings, duplicate originals and filters', async () => {
    const bytes = await workbook([...rows,...validateBatch('=1+1',2026)])
    const book = new Excel.Workbook()
    await book.xlsx.load(bytes)
    const sheet = book.worksheets[0]!
    expect(sheet.autoFilter).toBeTruthy()
    expect(sheet.getCell('B8').value).toBe('=1+1')
    expect(sheet.getCell('B8').formula).toBeFalsy()
    const data = await readFile(new File([bytes], 'results.xlsx'))
    expect(extract(data,1,true).preview.slice(0,2)).toEqual([' aaa-0001 ','AAA-0001'])
  })
})
