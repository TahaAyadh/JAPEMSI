import { createApp } from './app.js'
import { createDatabase } from './config/database.js'
import { readEnvironment } from './config/env.js'

try {
  const env = readEnvironment()
  const database = createDatabase(env)
  const server = createApp(env, database).listen(env.PORT, env.HOST, () => {
    console.info('JAPEMSI backend listening on %s:%d', env.HOST, env.PORT)
  })
  let stopping = false
  function shutdown(failed = false) {
    if (stopping) return
    stopping = true
    process.exitCode = failed ? 1 : 0
    const deadline = setTimeout(() => {
      console.error('Shutdown deadline exceeded.')
      process.exit(1)
    }, env.SHUTDOWN_TIMEOUT_MS)
    server.close(() => {
      void database.close().catch(() => {
        console.error('Database pool shutdown failed.')
        process.exitCode = 1
      }).finally(() => clearTimeout(deadline))
    })
  }
  server.on('error', () => { console.error('HTTP listener failed.'); shutdown(true) })
  process.once('SIGINT', () => shutdown())
  process.once('SIGTERM', () => shutdown())
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Backend configuration failed.')
  process.exitCode = 1
}