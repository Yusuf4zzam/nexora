import type { Language } from '@/stores/ui-store'

export const LOCALES: Record<Language, string> = { en: 'en-US', ar: 'ar-EG' }

export interface Formatters {
  currency: (value: number, opts?: { maximumFractionDigits?: number; compact?: boolean }) => string
  number: (value: number, opts?: Intl.NumberFormatOptions) => string
  compact: (value: number) => string
  percent: (value: number, fractionDigits?: number) => string
  /** Signed percent used for period-over-period change, e.g. +12.4% */
  signedPercent: (value: number) => string
  date: (value: string | number | Date, opts?: Intl.DateTimeFormatOptions) => string
  dateTime: (value: string | number | Date) => string
  monthYear: (value: string | number | Date) => string
  shortDay: (value: string | number | Date) => string
  relative: (value: string | number | Date, now?: number) => string
}

/**
 * Constructing an Intl formatter is far more expensive than using one, and chart axes call the formatters dozens of
 * times per render, so instances are created once per locale + options and reused.
 */
const intlCache = new Map<string, unknown>()
function cached<T>(kind: string, locale: string, options: object | undefined, create: () => T): T {
  const key = `${kind}|${locale}|${JSON.stringify(options ?? {})}`
  let instance = intlCache.get(key) as T | undefined
  if (!instance) {
    instance = create()
    intlCache.set(key, instance)
  }
  return instance
}
const numberFormat = (locale: string, options?: Intl.NumberFormatOptions) => cached('n', locale, options, () => new Intl.NumberFormat(locale, options))
const dateFormat = (locale: string, options: Intl.DateTimeFormatOptions) => cached('d', locale, options, () => new Intl.DateTimeFormat(locale, options))

export function createFormatters(language: Language, currency = 'USD'): Formatters {
  const locale = LOCALES[language]
  // Dates are bucketed in UTC by the (mock) API, so display them in UTC as well to avoid off-by-one days.
  const utc = { timeZone: 'UTC' } as const

  return {
    currency: (value, { maximumFractionDigits, compact } = {}) => {
      const parts = numberFormat(locale, {
        style: 'currency',
        currency,
        notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: maximumFractionDigits ?? (compact ? 1 : 2),
        minimumFractionDigits: compact ? 0 : maximumFractionDigits === 0 ? 0 : 2,
      }).formatToParts(value)
      // A Latin code such as "US$" is reordered to "$US" inside right-to-left text; isolating it keeps it reading "US$".
      return parts.map((p) => (language === 'ar' && p.type === 'currency' && /[A-Za-z]/.test(p.value) ? `\u2066${p.value}\u2069` : p.value)).join('')
    },
    number: (value, opts) => numberFormat(locale, opts).format(value),
    compact: (value) => numberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value),
    percent: (value, fractionDigits = 1) =>
      numberFormat(locale, { style: 'percent', maximumFractionDigits: fractionDigits, minimumFractionDigits: fractionDigits }).format(value / 100),
    signedPercent: (value) =>
      numberFormat(locale, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(value / 100),
    date: (value, opts) => dateFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', ...utc, ...opts }).format(new Date(value)),
    dateTime: (value) =>
      dateFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value)),
    monthYear: (value) => dateFormat(locale, { month: 'short', year: 'numeric', ...utc }).format(new Date(value)),
    shortDay: (value) => dateFormat(locale, { day: 'numeric', month: 'short', ...utc }).format(new Date(value)),
    relative: (value, now = Date.now()) => {
      const diff = new Date(value).getTime() - now
      const abs = Math.abs(diff)
      const rtf = cached('r', locale, undefined, () => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }))
      if (abs < 60_000) return rtf.format(0, 'second')
      if (abs < 3_600_000) return rtf.format(Math.round(diff / 60_000), 'minute')
      if (abs < 86_400_000) return rtf.format(Math.round(diff / 3_600_000), 'hour')
      if (abs < 30 * 86_400_000) return rtf.format(Math.round(diff / 86_400_000), 'day')
      if (abs < 365 * 86_400_000) return rtf.format(Math.round(diff / (30 * 86_400_000)), 'month')
      return rtf.format(Math.round(diff / (365 * 86_400_000)), 'year')
    },
  }
}
