import { Pool, type PoolClient, type QueryResultRow } from 'pg'
import type { Environment } from './env.js'
import { reportFailure } from '../utils/diagnostics.js'

export interface TransactionClient {
  query(sql: string, values?: unknown[]): Promise<unknown>
  release(destroy?: boolean): void
}

export async function withTransaction<T, Client extends TransactionClient>(
  pool: { connect(): Promise<Client> }, operation: (client: Client) => Promise<T>,
): Promise<T> {
  const client = await pool.connect()
  let destroy = false
  try {
    await client.query('BEGIN')
    const result = await operation(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try { await client.query('ROLLBACK') }
    catch { destroy = true }
    throw error
  } finally { client.release(destroy) }
}

export interface DatabaseHealth { check(): Promise<void> }

export function createDatabase(env: Environment) {
  const pool = new Pool({
    host: env.DB_HOST, port: env.DB_PORT, database: env.DB_NAME,
    user: env.DB_USER, password: env.DB_PASSWORD, max: env.DB_POOL_MAX,
    connectionTimeoutMillis: env.DB_CONNECT_TIMEOUT_MS,
    statement_timeout: env.DB_QUERY_TIMEOUT_MS,
    query_timeout: env.DB_QUERY_TIMEOUT_MS,
    idle_in_transaction_session_timeout: env.DB_QUERY_TIMEOUT_MS,
    idleTimeoutMillis: 30000,
    application_name: 'japemsi-backend',
  })
  pool.on('error', error => reportFailure('database.idle', error))
  return {
    async check() { await pool.query('SELECT 1') },
    query<Row extends QueryResultRow = QueryResultRow>(sql: string, values: unknown[] = []) {
      return pool.query<Row>(sql, values)
    },
    transaction<T>(operation: (client: PoolClient) => Promise<T>) {
      return withTransaction(pool, operation)
    },
    close() { return pool.end() },
  }
}
export type Database = DatabaseHealth & Pick<ReturnType<typeof createDatabase>, 'transaction'>
