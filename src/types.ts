export type ValidationResult = {
  identifier: string
  entity: 'Company' | 'LLP' | 'Unknown'
  listing?: 'Listed' | 'Unlisted'
  state?: string
  year?: number
  companyType?: string
  errors: string[]
}

export type BatchRow = ValidationResult & {
  line: number
  original: string
  occurrences: number[]
}
