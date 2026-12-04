import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import type { Environment } from './config/env.js'
import type { Database } from './config/database.js'
import { healthRoutes } from './routes/health.js'
import { registrationRoutes } from './routes/registrations.js'
import { errorHandler, notFound } from './middlewares/errors.js'

export function createApp(env: Environment, database: Database) {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS, limit: env.RATE_LIMIT_MAX,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: { code: 'RATE_LIMIT', message: 'Too many requests. Please try again later.' } },
  }))
  app.use(express.json({ limit: '16kb' }))
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  app.use('/api', healthRoutes(database))
  app.use('/api', registrationRoutes(database))
  app.use(notFound)
  app.use(errorHandler)
  return app
}