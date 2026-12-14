import { EXCEPTION_TYPES, type ExceptionType } from '../tracking/exceptions'

/** Reads ?type=; anything that is not a known exception type means "all". */
export function parseTypeFilter(params: URLSearchParams): ExceptionType | undefined {
  const type = params.get('type')
  return type && (EXCEPTION_TYPES as readonly string[]).includes(type) ? (type as ExceptionType) : undefined
}

export function serializeTypeFilter(type: ExceptionType | undefined): URLSearchParams {
  const p = new URLSearchParams()
  if (type) p.set('type', type)
  return p
}
