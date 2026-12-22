import { describe, expect, it } from 'vitest'
import { escapeCsvCell, toCsv } from './csv'

describe('escapeCsvCell()', () => {
  it('leaves simple values alone and blanks nullish ones', () => {
    expect(escapeCsvCell('hello')).toBe('hello')
    expect(escapeCsvCell(42)).toBe('42')
    expect(escapeCsvCell(true)).toBe('true')
    expect(escapeCsvCell(null)).toBe('')
    expect(escapeCsvCell(undefined)).toBe('')
  })

  it('quotes values containing commas, quotes or newlines (RFC 4180)', () => {
    expect(escapeCsvCell('a,b')).toBe('"a,b"')
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""')
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"')
  })

  it('neutralises spreadsheet formula injection', () => {
    expect(escapeCsvCell('=SUM(A1:A9)')).toBe("'=SUM(A1:A9)")
    expect(escapeCsvCell('+1+1')).toBe("'+1+1")
    expect(escapeCsvCell('@cmd')).toBe("'@cmd")
    expect(escapeCsvCell('-2+3')).toBe("'-2+3")
  })

  it('does not mangle legitimate negative numbers', () => {
    expect(escapeCsvCell(-5)).toBe('-5')
  })

  it('preserves Arabic text', () => {
    // The Arabic comma (،) is not a CSV delimiter, so no quoting is needed.
    expect(escapeCsvCell('أحمد، علي')).toBe('أحمد، علي')
    expect(escapeCsvCell('أحمد, علي')).toBe('"أحمد, علي"')
  })
})

describe('toCsv()', () => {
  it('joins rows with CRLF and includes the header', () => {
    expect(toCsv(['id', 'name'], [[1, 'A'], [2, 'B,C']])).toBe('id,name\r\n1,A\r\n2,"B,C"')
  })
})
