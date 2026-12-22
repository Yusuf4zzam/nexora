import type {
  ActivityEntry,
  AppNotification,
  Category,
  Customer,
  InventoryMovement,
  NotificationPrefs,
  Order,
  Product,
  StoreSettings,
  User,
} from '@/types/domain'
import { buildSeed } from './seed'

/** Bump when the seed shape changes so stale browser data is regenerated. */
export const DB_VERSION = 3
const STORAGE_KEY = 'nexora:db'

export interface Session {
  userId: string
  expiresAt: number
}

export interface DemoFlags {
  /** Every non-auth API call fails with a 500 — lets reviewers see error states. */
  forceErrors: boolean
  /** Adds ~1.5s latency to every call — lets reviewers see loading states. */
  slowNetwork: boolean
}

export interface Db {
  version: number
  users: User[]
  passwords: Record<string, string>
  sessions: Record<string, Session>
  categories: Category[]
  products: Product[]
  customers: Customer[]
  orders: Order[]
  movements: InventoryMovement[]
  activity: ActivityEntry[]
  notifications: AppNotification[]
  notificationPrefs: Record<string, NotificationPrefs>
  settings: StoreSettings
  traffic: Record<string, number>
  flags: DemoFlags
}

let cache: Db | null = null

function freshDb(): Db {
  return { version: DB_VERSION, ...buildSeed(), sessions: {}, flags: { forceErrors: false, slowNetwork: false } }
}

function read(): Db | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Db
    return parsed.version === DB_VERSION ? parsed : null
  } catch {
    return null
  }
}

/** The in-memory database, hydrated from localStorage (or freshly seeded). */
export function getDb(): Db {
  if (cache) return cache
  cache = read()
  if (!cache) {
    cache = freshDb()
    persist(cache)
  }
  return cache
}

export class StorageFullError extends Error {
  constructor() {
    super('Browser storage is full')
    this.name = 'StorageFullError'
  }
}

function persist(db: Db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'QuotaExceededError' || err.code === 22)) {
      throw new StorageFullError()
    }
    throw err
  }
}

/** Call after any mutation so it survives a page refresh. */
export function commit() {
  persist(getDb())
}

/** Regenerates all demo data. Sessions are kept so the user stays signed in. */
export function resetDb(keepSessions = true) {
  const sessions = keepSessions ? getDb().sessions : {}
  const flags = getDb().flags
  cache = { ...freshDb(), sessions, flags }
  persist(cache)
}

/** Test helper: drop the cache so the next getDb() re-reads/re-seeds. */
export function __resetDbForTests() {
  cache = null
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}

let idCounter = 0
export function newId(prefix: string) {
  idCounter++
  return `${prefix}_${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 5)}`
}
