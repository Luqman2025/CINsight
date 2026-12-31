import type { BatchRow } from '../types'
import type { Table } from './importFile'

type Format = 'csv' | 'xlsx'
export type FileJob = { file: File } | { rows: BatchRow[], format: Format }

function run<T>(job: FileJob): Promise<T> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./files.worker.ts', import.meta.url), { type: 'module' })
    function stop() {
      clearTimeout(timer)
      worker.terminate()
    }
    const timer = setTimeout(() => {
      stop()
      reject(Error('Processing timed out. Try a smaller file or batch.'))
    }, 45000)
    worker.onerror = () => {
      stop()
      reject(Error('File processing failed. Try a smaller file or batch.'))
    }
    worker.onmessage = ({ data }) => {
      stop()
      if (data.error) reject(Error(data.error))
      else resolve(data.result)
    }
    worker.postMessage(job)
  })
}

export const importTable = (file: File) => run<Table>({ file })

export async function download(rows: BatchRow[], format: Format) {
  const blob = await run<Blob>({ rows, format })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'CINsight-results.' + format
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
