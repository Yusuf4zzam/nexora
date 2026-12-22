import { describe, expect, it } from 'vitest'
import {
  daysBetween,
  endOfDay,
  isValidDay,
  previousRange,
  rangeForPreset,
  startOfDay,
  suggestGranularity,
  toDayKey,
} from './date-range'

const NOW = Date.parse('2026-12-22T10:00:00Z')

describe('date ranges', () => {
  it('builds inclusive presets ending today', () => {
    expect(rangeForPreset('7d', NOW)).toEqual({ from: '2026-12-16', to: '2026-12-22' })
    expect(rangeForPreset('30d', NOW)).toEqual({ from: '2026-11-23', to: '2026-12-22' })
  })

  it('computes the immediately preceding range of equal length', () => {
    const range = rangeForPreset('7d', NOW)
    const prev = previousRange(range.from, range.to)
    expect(prev).toEqual({ from: '2026-12-09', to: '2026-12-15' })
    expect(daysBetween(prev.from, prev.to)).toBe(daysBetween(range.from, range.to))
  })

  it('validates day strings', () => {
    expect(isValidDay('2026-12-22')).toBe(true)
    expect(isValidDay('22/12/2026')).toBe(false)
    expect(isValidDay('2026-13-45')).toBe(false)
    expect(isValidDay('')).toBe(false)
    expect(isValidDay(null)).toBe(false)
  })

  it('spans a full day between start and end', () => {
    expect(endOfDay('2026-12-22') - startOfDay('2026-12-22')).toBe(86_399_999)
    expect(toDayKey(startOfDay('2026-12-22'))).toBe('2026-12-22')
  })

  it('picks a sensible chart granularity', () => {
    expect(suggestGranularity('2026-12-01', '2026-12-07')).toBe('day')
    expect(suggestGranularity('2026-01-01', '2026-12-22')).toBe('month')
  })
})
