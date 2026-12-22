import { describe, expect, it } from 'vitest'

type Dict = Record<string, unknown>

const files = import.meta.glob<Dict>('./locales/*/*.json', { eager: true, import: 'default' })

function byLang(lang: string) {
  const out: Record<string, Dict> = {}
  for (const [path, content] of Object.entries(files)) {
    const m = /\.\/locales\/(\w+)\/(\w+)\.json$/.exec(path)
    if (m && m[1] === lang) out[m[2]!] = content
  }
  return out
}

function flatten(obj: Dict, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object') Object.assign(out, flatten(v as Dict, key))
    else out[key] = String(v)
  }
  return out
}

/** `key_one` / `key_other` etc. collapse to `key` so plural sets can differ per language. */
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/
const baseKey = (k: string) => k.replace(PLURAL_SUFFIX, '')
const placeholders = (s: string) => [...s.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]!).sort()

const en = flatten(byLang('en'))
const ar = flatten(byLang('ar'))

describe('locale files', () => {
  it('ship the same set of feature files in both languages', () => {
    expect(Object.keys(byLang('ar')).sort()).toEqual(Object.keys(byLang('en')).sort())
  })

  it('have identical keys (ignoring plural suffixes)', () => {
    const enKeys = new Set(Object.keys(en).map(baseKey))
    const arKeys = new Set(Object.keys(ar).map(baseKey))
    const missingInAr = [...enKeys].filter((k) => !arKeys.has(k))
    const missingInEn = [...arKeys].filter((k) => !enKeys.has(k))
    expect({ missingInAr, missingInEn }).toEqual({ missingInAr: [], missingInEn: [] })
  })

  it('never leave a value empty', () => {
    const empty = [...Object.entries(en), ...Object.entries(ar)].filter(([, v]) => v.trim() === '').map(([k]) => k)
    expect(empty).toEqual([])
  })

  it('use the same interpolation placeholders in both languages', () => {
    // Arabic singular/dual/zero forms are written as words ("وحدة واحدة"), so they may drop the number.
    const MAY_DROP_NUMBER = /_(zero|one|two)$/
    const mismatches: string[] = []
    for (const [key, value] of Object.entries(en)) {
      const arValue = ar[key]
      if (arValue === undefined) continue
      const enP = placeholders(value)
      const arP = placeholders(arValue)
      const ok = MAY_DROP_NUMBER.test(key) ? arP.every((p) => enP.includes(p)) : enP.join() === arP.join()
      if (!ok) mismatches.push(key)
    }
    expect(mismatches).toEqual([])
  })

  it('provide the full Arabic plural set wherever Arabic uses plurals', () => {
    const arPluralBases = new Set(Object.keys(ar).filter((k) => PLURAL_SUFFIX.test(k)).map(baseKey))
    const incomplete: string[] = []
    for (const base of arPluralBases) {
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) {
        if (!(`${base}_${form}` in ar)) incomplete.push(`${base}_${form}`)
      }
    }
    expect(incomplete).toEqual([])
  })

  it('actually translate (Arabic text is not a copy of English for UI strings)', () => {
    const arabicLetters = /[\u0600-\u06FF]/
    const untranslated = Object.entries(ar).filter(
      ([k, v]) => !arabicLetters.test(v) && /[A-Za-z]{4,}/.test(v) && en[k] === v && !/{{|@|\.com|CSV|Nexora|PDF/.test(v),
    )
    expect(untranslated.map(([k]) => k)).toEqual([])
  })
})
