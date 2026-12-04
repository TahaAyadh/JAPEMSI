export type Candidate = { cin: string; nom: string; prenom: string; email: string; num_tel?: string }

export class RegistrationError extends Error {
  constructor(message: string, public fields: { field: string; message: string }[] = []) {
    super(message)
  }
}

export async function submitRegistration(candidate: Candidate) {
  let response: Response
  try {
    response = await fetch('/api/registrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(candidate),
    })
  } catch {
    throw new RegistrationError('Unable to reach the registration service. Please try again.')
  }
  const result = await response.json().catch(() => null)
  if ((response.status === 200 || response.status === 201) && result?.status === 'PENDING') return
  if (!response.ok) {
    const message = result?.error?.message
    const fields = Array.isArray(result?.error?.fields) ? result.error.fields.filter(
      (item: unknown): item is { field: string; message: string } =>
        typeof item === 'object' && item !== null && 'field' in item && 'message' in item &&
        typeof item.field === 'string' && typeof item.message === 'string',
    ) : []
    throw new RegistrationError(typeof message === 'string' ? message :
      'Registration could not be confirmed. Please try again.', fields)
  }
  throw new RegistrationError('The registration service returned an unexpected response. Submission could not be confirmed.')
}
