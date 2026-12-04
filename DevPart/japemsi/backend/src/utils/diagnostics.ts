export function databaseErrorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code
  return typeof code === 'string' && /^[A-Z0-9_]{2,32}$/.test(code) ? code : undefined
}

export function reportFailure(operation: string, error: unknown) {
  console.error(JSON.stringify({ operation, code: databaseErrorCode(error) ?? 'UNKNOWN' }))
}
