import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import { HttpError } from '../utils/http-error.js'
import { databaseErrorCode, reportFailure } from '../utils/diagnostics.js'

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, 'NOT_FOUND', 'Endpoint not found.'))
}
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) { next(error); return }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } })
    return
  }
  if (error instanceof ZodError) {
    res.status(400).json({ error: { code: 'VALIDATION', message: 'Check the submitted fields.',
      fields: error.issues.map(issue => ({ field: issue.path.join('.'), message: issue.message })) } })
    return
  }
  const type = (error as { type?: string } | null)?.type
  if (type === 'entity.parse.failed' || type === 'entity.too.large' || type === 'encoding.unsupported' ||
    type === 'charset.unsupported') {
    const status = type === 'entity.too.large' ? 413 : type.endsWith('unsupported') ? 415 : 400
    res.status(status).json({ error: { code: 'INVALID_REQUEST', message: 'Invalid request body.' } })
    return
  }
  const code = databaseErrorCode(error)
  if (code === '23505') {
    res.status(409).json({ error: { code: 'REGISTRATION_CONFLICT',
      message: 'An application conflicts with an existing CIN or email.' } })
    return
  }
  reportFailure('request.failure', error)
  if (code === '42501') {
    res.status(503).json({ error: { code: 'REGISTRATION_UNAVAILABLE', message: 'Registration is temporarily unavailable.' } })
    return
  }
  if (code?.startsWith('08') || ['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT',
    'EHOSTUNREACH', 'ENETUNREACH', 'EACCES', '28P01', '28000', '3D000', '57P01', '57P03', '57014', '53300']
    .includes(code ?? '') || (error instanceof Error && /^(Connection terminated|Connection terminated unexpectedly|Connection terminated due to connection timeout|timeout exceeded when trying to connect|Query read timeout)$/.test(error.message))) {
    res.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'Registration service is temporarily unavailable.' } })
    return
  }
  res.status(500).json({ error: { code: 'INTERNAL', message: 'An unexpected error occurred.' } })
}