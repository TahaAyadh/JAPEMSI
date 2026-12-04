import { z } from 'zod'

const integer = (fallback: number, max: number) => z.coerce.number().int().positive().max(max).default(fallback)
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().trim().min(1).default('127.0.0.1'),
  PORT: integer(3001, 65535),
  DB_HOST: z.string().trim().min(1).default('192.168.56.10'),
  DB_PORT: integer(5432, 65535),
  DB_NAME: z.string().trim().min(1).default('japemsi'),
  DB_USER: z.string().trim().min(1).default('japemsi_app'),
  DB_PASSWORD: z.string().min(1),
  DB_POOL_MAX: integer(10, 100),
  DB_CONNECT_TIMEOUT_MS: integer(3000, 60000),
  DB_QUERY_TIMEOUT_MS: integer(5000, 300000),
  RATE_LIMIT_WINDOW_MS: integer(60000, 3600000),
  RATE_LIMIT_MAX: integer(100, 100000),
  SHUTDOWN_TIMEOUT_MS: integer(10000, 60000),
})
export type Environment = z.infer<typeof envSchema>
export function readEnvironment(source: NodeJS.ProcessEnv = process.env): Environment {
  const result = envSchema.safeParse(source)
  if (!result.success) {
    throw new Error('Invalid environment variables: ' + [...new Set(result.error.issues.map(issue => issue.path.join('.')))].join(', '))
  }
  return result.data
}