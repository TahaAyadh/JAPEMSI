import type { Database } from '../config/database.js'
import { hasPendingApplication, insertCandidate } from '../repositories/registrations.js'
import type { RegistrationInput } from '../validators/registration.js'
import { HttpError } from '../utils/http-error.js'
import { reportFailure } from '../utils/diagnostics.js'

export function registrationService(database: Pick<Database, 'transaction'>) {
  return {
    async register(candidate: RegistrationInput) {
      await database.transaction(async client => {
        const studentId = await insertCandidate(client, candidate)
        if (!await hasPendingApplication(client, studentId)) {
          reportFailure('registration.application_check', { code: 'TRIGGER_RESULT_INVALID' })
          throw new HttpError(503, 'APPLICATION_UNAVAILABLE', 'Registration is temporarily unavailable.')
        }
      })
      return { status: 'PENDING' as const }
    },
  }
}
