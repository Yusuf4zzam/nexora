export const DAY_MS = 86_400_000

export type RangePreset = '7d' | '30d' | '90d' | '12m'
export type Granularity = 'day' | 'week' | 'month'

/** Longest range the analytics API accepts. */
export const MAX_RANGE_DAYS = 400

export const RANGE_DAYS: Record<RangePreset, number> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 }

/** `YYYY-MM-DD` of an instant, in UTC (the store's reporting timezone for the demo). */
export function toDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

/** Start of the given `YYYY-MM-DD` day (UTC). */
export function startOfDay(day: string): number {
  return Date.parse(`${day}T00:00:00.000Z`)
}

/** Last millisecond of the given `YYYY-MM-DD` day (UTC). */
export function endOfDay(day: string): number {
  return Date.parse(`${day}T23:59:59.999Z`)
}

export function isValidDay(day: string | null | undefined): day is string {
  return !!day && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(startOfDay(day))
}

/** Inclusive range ending today. */
export function rangeForPreset(preset: RangePreset, now: number = Date.now()): { from: string; to: string } {
  const days = RANGE_DAYS[preset]
  return { from: toDayKey(now - (days - 1) * DAY_MS), to: toDayKey(now) }
}

/** The equally long range that immediately precedes `[from, to]`. */
export function previousRange(from: string, to: string): { from: string; to: string } {
  const length = Math.round((endOfDay(to) - startOfDay(from)) / DAY_MS)
  const prevTo = startOfDay(from) - DAY_MS
  return { from: toDayKey(prevTo - (length - 1) * DAY_MS), to: toDayKey(prevTo) }
}

export function daysBetween(from: string, to: string): number {
  return Math.round((endOfDay(to) - startOfDay(from)) / DAY_MS)
}

export function suggestGranularity(from: string, to: string): Granularity {
  const days = daysBetween(from, to)
  if (days <= 92) return 'day'
  if (days <= 200) return 'week'
  return 'month'
}
