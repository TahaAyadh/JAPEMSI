import type { RequestHandler } from 'express'
import type { registrationService } from '../services/registrations.js'
import type { RegistrationInput } from '../validators/registration.js'

export function registerCandidate(service: ReturnType<typeof registrationService>): RequestHandler {
  return async (_req, res) => {
    const candidate = res.locals.body as RegistrationInput
    const result = await service.register(candidate)
    res.status(201).json(result)
  }
}
