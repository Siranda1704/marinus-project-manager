// English/Spanish setup (react-i18next). Every word on screen comes from locales/en.json and
// locales/es.json. Text people type (notes, instructions) is shown exactly as written.
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import en from './locales/en.json'
import es from './locales/es.json'

const STORAGE_KEY = 'marinus.language'

function savedLanguage() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null // private mode or blocked storage: fall back to the browser language
  }
}

function browserLanguage() {
  return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en'
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es } },
  lng: savedLanguage() || browserLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes text
})

document.documentElement.lang = i18n.language

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
  try {
    localStorage.setItem(STORAGE_KEY, language)
  } catch {
    // storage unavailable: the choice still applies until the page is closed
  }
})

export default i18n
