import type { PoolClient } from 'pg'
import type { RegistrationInput } from '../validators/registration.js'

export async function insertCandidate(client: PoolClient, candidate: RegistrationInput): Promise<string> {
  const result = await client.query<{ id_user: string }>(
    `INSERT INTO public.users (cin, nom, prenom, email, num_tel)
     VALUES ($1, $2, $3, $4, $5) RETURNING id_user::text`,
    [candidate.cin, candidate.nom, candidate.prenom, candidate.email, candidate.num_tel],
  )
  return result.rows[0].id_user
}

export async function hasPendingApplication(client: PoolClient, studentId: string): Promise<boolean> {
  const result = await client.query<{ status: string; date_decision: unknown }>(
    'SELECT status, date_decision FROM public.demande WHERE id_user = $1',
    [studentId],
  )
  return result.rows.length === 1 && result.rows[0].status === 'PENDING' && result.rows[0].date_decision === null
}
