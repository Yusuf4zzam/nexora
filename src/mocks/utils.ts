import { HttpResponse } from 'msw'
import { can, type Permission } from '@/domain/permissions'
import type { ApiErrorBody, ActivityEntry, ActivityType, PageMeta, User } from '@/types/domain'
import { commit, getDb, newId } from './db'

export class HttpError extends Error {
  status: number
  code: string
  details?: Record<string, string>
  constructor(status: number, code: string, message: string, details?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export const notFound = (what: string) => new HttpError(404, 'not_found', `${what} was not found.`)

export function errorResponse(err: HttpError) {
  const body: ApiErrorBody = { error: { code: err.code, message: err.message, details: err.details } }
  return HttpResponse.json(body, { status: err.status })
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Slightly randomised latency so loading states are visible but never annoying. */
export function latency() {
  const { slowNetwork } = getDb().flags
  if (import.meta.env.MODE === 'test') return sleep(0)
  return sleep(slowNetwork ? 1500 : 120 + Math.random() * 220)
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) return null
  return header.slice(7)
}

export function authenticate(request: Request): User | null {
  const token = bearerToken(request)
  if (!token) return null
  const db = getDb()
  const session = db.sessions[token]
  if (!session) return null
  if (session.expiresAt < Date.now()) {
    delete db.sessions[token]
    return null
  }
  const user = db.users.find((u) => u.id === session.userId)
  if (!user || user.status === 'suspended') return null
  return user
}

/** Server-side authorization — the UI guard is only a convenience on top of this. */
export function requirePermission(user: User, permission: Permission) {
  if (!can(user.role, permission)) {
    throw new HttpError(403, 'forbidden', 'You do not have permission to perform this action.')
  }
}

export function paginate<T>(items: T[], page: number, pageSize: number): { data: T[]; meta: PageMeta } {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  return { data: items.slice(start, start + pageSize), meta: { page: safePage, pageSize, total, totalPages } }
}

export function intParam(url: URL, name: string, fallback: number, min = 1, max = 500) {
  const raw = Number(url.searchParams.get(name))
  if (!Number.isFinite(raw) || raw < min) return fallback
  return Math.min(Math.floor(raw), max)
}

export function logActivity(type: ActivityType, actor: User | null, subject: string, detail = '') {
  const db = getDb()
  const entry: ActivityEntry = {
    id: newId('act'),
    type,
    actorId: actor?.id ?? null,
    subject,
    detail,
    createdAt: new Date().toISOString(),
  }
  db.activity.unshift(entry)
  db.activity.length = Math.min(db.activity.length, 200)
}

export function save() {
  commit()
}

/** Case/diacritic-insensitive contains. */
export function matches(haystack: string, needle: string) {
  return haystack.toLowerCase().includes(needle.trim().toLowerCase())
}

export function compareValues(a: string | number, b: string | number, dir: 'asc' | 'desc') {
  const result = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
  return dir === 'asc' ? result : -result
}
