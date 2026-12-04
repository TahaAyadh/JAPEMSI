import { Router } from 'express'
import type { DatabaseHealth } from '../config/database.js'
import { HttpError } from '../utils/http-error.js'
import { reportFailure } from '../utils/diagnostics.js'

export function healthRoutes(database: DatabaseHealth) {
  const router = Router()
  router.get('/health', (_req, res) => res.json({ status: 'ok' }))
  router.get('/health/db', async (_req, res) => {
    try { await database.check() }
    catch (error) {
      reportFailure('database.health', error)
      throw new HttpError(503, 'DATABASE_UNAVAILABLE', 'Database is unavailable.')
    }
    res.json({ status: 'ok' })
  })
  return router
}