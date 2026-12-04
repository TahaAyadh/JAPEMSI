import { deepEqual, equal, match } from 'node:assert/strict'
import { test } from 'node:test'
import type { PoolClient } from 'pg'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { readEnvironment } from '../src/config/env.js'
import { withTransaction } from '../src/config/database.js'

const env = readEnvironment({ DB_PASSWORD: 'isolated-test-value' })
const candidate = { cin: 'QA987650', nom: 'Example', prenom: 'Candidate',
  email: 'candidate@example.invalid', num_tel: '0600000000' }

function fixture(options: { insertError?: string; application?: { status: string; date_decision: unknown }[];
  offline?: boolean; commitError?: boolean } = {}) {
  const queries: { sql: string; values?: unknown[] }[] = []
  let released = false
  const database = {
    async check() {},
    async transaction<T>(operation: (client: PoolClient) => Promise<T>) {
      return withTransaction({
        async connect() {
          if (options.offline) throw Object.assign(new Error('private connection details'), { code: 'ECONNREFUSED' })
          return {
            async query(sql: string, values?: unknown[]) {
              queries.push({ sql, values })
              if (sql.startsWith('INSERT')) {
                if (options.insertError) throw Object.assign(new Error('private candidate data'), { code: options.insertError })
                return { rows: [{ id_user: '9007199254740993' }] }
              }
              if (sql.startsWith('SELECT status')) {
                return { rows: options.application ?? [{ status: 'PENDING', date_decision: null }] }
              }
              if (sql === 'COMMIT' && options.commitError) throw Object.assign(new Error('private details'), { code: 'ECONNRESET' })
              return { rows: [] }
            },
            release() { released = true },
          } as unknown as PoolClient
        },
      }, operation)
    },
  }
  return { app: createApp(env, database), queries, released: () => released }
}

test('registration binds values and commits only after checking the trigger-created application', async () => {
  const { app, queries, released } = fixture()
  const result = await request(app).post('/api/registrations').send(candidate).expect(201)
  deepEqual(result.body, { status: 'PENDING' })
  equal(queries[0].sql, 'BEGIN')
  match(queries[1].sql, /INSERT INTO public.users \(cin, nom, prenom, email, num_tel\)/)
  deepEqual(queries[1].values, [candidate.cin, candidate.nom, candidate.prenom, candidate.email, candidate.num_tel])
  deepEqual(queries[2].values, ['9007199254740993'])
  equal(queries.at(-1)?.sql, 'COMMIT')
  equal(queries.some(query => /INSERT INTO (public\.)?demande/.test(query.sql)), false)
  equal(released(), true)
})

test('blank and omitted telephone numbers are inserted as null', async () => {
  for (const num_tel of ['', undefined]) {
    const { app, queries } = fixture()
    await request(app).post('/api/registrations').send({ ...candidate, num_tel }).expect(201)
    equal(queries[1].values?.[4], null)
  }
})

test('invalid, unknown and manually supplied ID fields are rejected before accessing PostgreSQL', async () => {
  for (const body of [{}, { ...candidate, id_user: '1' }, { ...candidate, cin: '' },
    { ...candidate, email: 'invalid' }, { ...candidate, num_tel: '1'.repeat(21) }]) {
    const { app, queries } = fixture()
    const result = await request(app).post('/api/registrations').send(body).expect(400)
    equal(result.body.error.code, 'VALIDATION')
    equal(queries.length, 0)
  }
})

test('uniqueness conflicts roll back with a generic 409 response', async () => {
  const { app, queries, released } = fixture({ insertError: '23505' })
  const result = await request(app).post('/api/registrations').send(candidate).expect(409)
  equal(result.body.error.code, 'REGISTRATION_CONFLICT')
  equal(JSON.stringify(result.body).includes('private candidate data'), false)
  equal(queries.at(-1)?.sql, 'ROLLBACK')
  equal(released(), true)
})

test('missing or invalid trigger output rolls back the user insert', async () => {
  for (const application of [[], [{ status: 'ACCEPTED', date_decision: null }],
    [{ status: 'PENDING', date_decision: '2026-12-04' }],
    [{ status: 'PENDING', date_decision: null }, { status: 'PENDING', date_decision: null }]]) {
    const { app, queries } = fixture({ application })
    equal((await request(app).post('/api/registrations').send(candidate).expect(503)).body.error.code,
      'APPLICATION_UNAVAILABLE')
    equal(queries.at(-1)?.sql, 'ROLLBACK')
    equal(queries.some(query => query.sql === 'COMMIT'), false)
  }
})

test('connection, privilege, trigger and commit failures are sanitized', async () => {
  for (const [options, expected] of [
    [{ offline: true }, 503], [{ insertError: '42501' }, 503],
    [{ insertError: '23514' }, 500], [{ commitError: true }, 503],
  ] as const) {
    const { app } = fixture(options)
    const result = await request(app).post('/api/registrations').send(candidate).expect(expected)
    equal(JSON.stringify(result.body).includes('private'), false)
    equal(result.body.status, undefined)
  }
})
