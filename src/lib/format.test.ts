import { describe, expect, it } from 'vitest'
import { createFormatters } from './format'

describe('createFormatters()', () => {
  it('formats English currency and numbers', () => {
    const f = createFormatters('en', 'USD')
    expect(f.currency(1234.5)).toBe('$1,234.50')
    expect(f.number(1234567)).toBe('1,234,567')
  })

  it('formats Arabic numbers with Arabic-Indic digits', () => {
    const f = createFormatters('ar', 'USD')
    expect(f.number(123)).toBe('١٢٣')
    expect(f.currency(10)).toMatch(/[٠-٩]/)
  })

  it('keeps a Latin currency code like "US$" in one left-to-right run inside Arabic text', () => {
    const text = createFormatters('ar', 'USD').currency(10)
    expect(text).toContain('\u2066US$\u2069')
    // Symbols that are not Latin letters need no isolation.
    expect(createFormatters('ar', 'EUR').currency(10)).not.toContain('\u2066')
    // English output is untouched.
    expect(createFormatters('en', 'USD').currency(10)).not.toMatch(/[\u2066\u2069]/)
  })

  it('switches currency', () => {
    expect(createFormatters('en', 'EUR').currency(10)).toContain('€')
    expect(createFormatters('en', 'GBP').currency(10)).toContain('£')
  })

  it('formats dates in UTC regardless of the machine timezone', () => {
    const f = createFormatters('en', 'USD')
    expect(f.date('2026-03-01T23:30:00Z')).toContain('Mar 1')
  })
})
