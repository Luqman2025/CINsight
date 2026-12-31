import { readFile } from './importFile'
import { exportBlob } from './exportFile'
import type { FileJob } from './files'

self.onmessage = async ({ data }: MessageEvent<FileJob>) => {
  try {
    const result = 'file' in data ? await readFile(data.file) : await exportBlob(data.rows, data.format)
    self.postMessage({ result })
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Cannot process this file.' })
  }
}
