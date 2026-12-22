import { http, HttpResponse } from 'msw'
import type { z } from 'zod'
import type { Permission } from '@/domain/permissions'
import type { User } from '@/types/domain'
import { StorageFullError, getDb, type Db } from './db'
import { HttpError, authenticate, errorResponse, latency, requirePermission } from './utils'

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'
type Params = Record<string, string>

interface BaseContext<P> {
  request: Request
  url: URL
  params: P
  db: Db
}
export interface RouteContext<P = Params> extends BaseContext<P> {
  user: User
}

interface RouteOptions {
  permission?: Permission
  /** Skip the simulated-failure flag (used by the demo-tools endpoints themselves). */
  ignoreFlags?: boolean
}

function toResponse(result: unknown): Response {
  if (result instanceof Response) return result
  if (result === undefined) return new HttpResponse(null, { status: 204 })
  return HttpResponse.json(result as Record<string, unknown>)
}

async function run(fn: () => unknown): Promise<Response> {
  try {
    return toResponse(await fn())
  } catch (err) {
    if (err instanceof HttpError) return errorResponse(err)
    if (err instanceof StorageFullError) {
      return errorResponse(new HttpError(507, 'storage_full', 'Browser storage is full. Reset demo data in Settings to free space.'))
    }
    console.error('[mock-api] unhandled error', err)
    return errorResponse(new HttpError(500, 'internal_error', 'Something went wrong on our side.'))
  }
}

function assertNoForcedError(options: RouteOptions) {
  if (getDb().flags.forceErrors && !options.ignoreFlags) {
    throw new HttpError(500, 'simulated_failure', 'Simulated server failure (demo tools).')
  }
}

/** Authenticated route with optional permission enforcement. */
export function route<P extends Params = Params>(
  method: Method,
  path: string,
  options: RouteOptions,
  handler: (ctx: RouteContext<P>) => unknown,
) {
  return http[method](path, async ({ request, params }) => {
    await latency()
    return run(() => {
      assertNoForcedError(options)
      const user = authenticate(request)
      if (!user) throw new HttpError(401, 'unauthenticated', 'Your session has expired. Please sign in again.')
      if (options.permission) requirePermission(user, options.permission)
      return handler({ request, url: new URL(request.url), params: params as P, db: getDb(), user })
    })
  })
}

/** Route that needs no session (login, forgot password). */
export function publicRoute<P extends Params = Params>(
  method: Method,
  path: string,
  handler: (ctx: BaseContext<P>) => unknown,
) {
  return http[method](path, async ({ request, params }) => {
    await latency()
    return run(() => handler({ request, url: new URL(request.url), params: params as P, db: getDb() }))
  })
}

/** Parses and validates a JSON body with the same Zod schema the form uses. */
export async function parseBody<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    throw new HttpError(400, 'bad_request', 'Request body must be valid JSON.')
  }
  const result = schema.safeParse(raw)
  if (!result.success) {
    const details: Record<string, string> = {}
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_'
      details[key] ??= issue.message
    }
    throw new HttpError(422, 'validation_error', 'Some fields are invalid.', details)
  }
  return result.data
}

export const created = (data: unknown) => HttpResponse.json(data as Record<string, unknown>, { status: 201 })
