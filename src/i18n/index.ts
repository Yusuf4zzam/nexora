import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { useUiStore, type Language } from '@/stores/ui-store'

type Dict = Record<string, unknown>

/** Every `locales/<lang>/<feature>.json` becomes `translation.<feature>.*`. */
function loadResources() {
  const files = import.meta.glob<Dict>('./locales/*/*.json', { eager: true, import: 'default' })
  const resources: Record<string, { translation: Dict }> = { en: { translation: {} }, ar: { translation: {} } }
  for (const [path, content] of Object.entries(files)) {
    const match = /\.\/locales\/(\w+)\/(\w+)\.json$/.exec(path)
    if (!match) continue
    const [, lang, namespace] = match
    resources[lang as string]!.translation[namespace as string] = content
  }
  return resources
}

export function applyDocumentLanguage(language: Language) {
  const root = document.documentElement
  root.lang = language
  root.dir = language === 'ar' ? 'rtl' : 'ltr'
}

void i18n.use(initReactI18next).init({
  resources: loadResources(),
  lng: useUiStore.getState().language,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
})

applyDocumentLanguage(useUiStore.getState().language)

// One-way sync: the Zustand preference is the source of truth.
useUiStore.subscribe((state, prev) => {
  if (state.language !== prev.language) {
    void i18n.changeLanguage(state.language)
    applyDocumentLanguage(state.language)
  }
})

export default i18n
