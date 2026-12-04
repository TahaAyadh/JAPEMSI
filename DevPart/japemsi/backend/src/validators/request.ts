import type { RequestHandler } from 'express'
import type { z } from 'zod'

// The parsed value is available to future controllers without trusting req.body.
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, res, next) => {
    res.locals.body = schema.parse(req.body)
    next()
  }
}