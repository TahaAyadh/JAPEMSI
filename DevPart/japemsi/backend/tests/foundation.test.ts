import { deepEqual, equal, rejects, throws } from 'node:assert/strict'
import { test } from 'node:test'
import express from 'express'
import request from 'supertest'
import { z } from 'zod'
import { readEnvironment } from '../src/config/env.js'
import { createApp as buildApp } from '../src/app.js'
import type { DatabaseHealth } from '../src/config/database.js'
import { withTransaction } from '../src/config/database.js'
import { errorHandler } from '../src/middlewares/errors.js'
import { validateBody } from '../src/validators/request.js'

function createApp(env: ReturnType<typeof readEnvironment>, health: DatabaseHealth) {
  return buildApp(env, { ...health, async transaction(): Promise<never> { throw new Error('Unexpected database transaction') } })
}

const env = readEnvironment({ DB_PASSWORD: 'isolated-test-value' })
test('environment validation and redaction', () => {
  equal(env.DB_HOST, '192.168.56.10')
  equal(env.PORT, 3001)
  for (const value of [{}, { DB_PASSWORD: '' }, { DB_PASSWORD: 'isolated-test-value', DB_PORT: '0' },
    { DB_PASSWORD: 'isolated-test-value', DB_POOL_MAX: '101' }]) {
    throws(() => readEnvironment(value))
  }
  throws(() => readEnvironment({ DB_PASSWORD: 'sensitive-test-marker', PORT: 'invalid' }),
    error => error instanceof Error && !error.message.includes('sensitive-test-marker'))
})

test('liveness does not access the database', async () => {
  let checked = false
  const app = createApp(env, { async check() { checked = true; throw new Error('offline') } })
  const result = await request(app).get('/api/health').expect(200)
  deepEqual(result.body, { status: 'ok' })
  equal(checked, false)
  equal(result.headers['x-powered-by'], undefined)
  equal(result.headers['x-content-type-options'], 'nosniff')
})

test('database health succeeds and sanitizes failures', async () => {
  let checked = 0
  const success = createApp(env, { async check() { checked++ } })
  deepEqual((await request(success).get('/api/health/db').expect(200)).body, { status: 'ok' })
  equal(checked, 1)
  const failure = createApp(env, { async check() { throw new Error('private SQL and credentials') } })
  deepEqual((await request(failure).get('/api/health/db').expect(503)).body,
    { error: { code: 'DATABASE_UNAVAILABLE', message: 'Database is unavailable.' } })
})

test('unknown endpoints, malformed JSON, and body limits use JSON errors', async () => {
  const app = createApp(env, { async check() {} })
  deepEqual((await request(app).get('/api/missing').expect(404)).body,
    { error: { code: 'NOT_FOUND', message: 'Endpoint not found.' } })
  await request(app).post('/api/missing').set('Content-Type', 'application/json').send('{').expect(400)
  await request(app).post('/api/missing').send({ value: 'x'.repeat(17000) }).expect(413)
})

test('central handler sanitizes unexpected errors and validation infrastructure parses input', async () => {
  const app = express()
  app.use(express.json())
  app.post('/validate', validateBody(z.object({ count: z.number().int().positive() })),
    (_req, res) => res.json(res.locals.body))
  app.get('/failure', async () => { throw new Error('private SQL and credentials') })
  app.use(errorHandler)
  deepEqual((await request(app).get('/failure').expect(500)).body,
    { error: { code: 'INTERNAL', message: 'An unexpected error occurred.' } })
  await request(app).post('/validate').send({ count: -1 }).expect(400)
  deepEqual((await request(app).post('/validate').send({ count: 1 }).expect(200)).body, { count: 1 })
})

test('rate limits are configurable', async () => {
  const app = createApp({ ...env, RATE_LIMIT_MAX: 1 }, { async check() {} })
  await request(app).get('/api/health').expect(200)
  equal((await request(app).get('/api/health').expect(429)).body.error.code, 'RATE_LIMIT')
})

test('transactions commit with bound values and release the client', async () => {
  const statements: unknown[] = []
  const client = {
    async query(sql: string, values?: unknown[]) { statements.push([sql, values]) },
    release(destroy?: boolean) { statements.push(['release', destroy]) },
  }
  const result = await withTransaction({ async connect() { return client } }, async connected => {
    equal(connected, client)
    await connected.query('SELECT $1::int', [1])
    return 'done'
  })
  equal(result, 'done')
  deepEqual(statements, [['BEGIN', undefined], ['SELECT $1::int', [1]], ['COMMIT', undefined], ['release', false]])
})

test('transactions roll back operation and commit failures, discard a client on rollback failure', async () => {
  for (const failure of ['operation', 'COMMIT', 'ROLLBACK']) {
    const statements: unknown[] = []
    const original = new Error('operation failed')
    const client = {
      async query(sql: string) {
        statements.push(sql)
        if (sql === failure) throw original
      },
      release(destroy?: boolean) { statements.push(['release', destroy]) },
    }
    await rejects(withTransaction({ async connect() { return client } }, async () => {
      if (failure !== 'COMMIT') throw original
    }), error => error === original)
    deepEqual(statements, failure === 'COMMIT'
      ? ['BEGIN', 'COMMIT', 'ROLLBACK', ['release', false]]
      : ['BEGIN', 'ROLLBACK', ['release', failure === 'ROLLBACK']])
  }
})

test('connection acquisition failure propagates', async () => {
  await rejects(withTransaction({ async connect(): Promise<never> { throw new Error('offline') } },
    async () => {}), /offline/)
})
