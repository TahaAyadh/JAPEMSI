import { Router } from 'express'
import type { Database } from '../config/database.js'
import { registerCandidate } from '../controllers/registrations.js'
import { registrationService } from '../services/registrations.js'
import { validateBody } from '../validators/request.js'
import { registrationSchema } from '../validators/registration.js'

export function registrationRoutes(database: Database) {
  const router = Router()
  router.post('/registrations', validateBody(registrationSchema),
    registerCandidate(registrationService(database)))
  return router
}
