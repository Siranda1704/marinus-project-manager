// Display helpers. Money arrives from the API as strings like "1250.00": the server does every
// calculation. Number() below is only for showing a value, never for arithmetic.
import i18n from './i18n.js'

function locale() {
  return i18n.language === 'es' ? 'es-US' : 'en-US'
}

export function formatMoney(value) {
  if (value === null || value === undefined || value === '') return '—'
  return new Intl.NumberFormat(locale(), { style: 'currency', currency: 'USD' }).format(
    Number(value),
  )
}

// "2026-11-30" -> local date (no timezone shift: built from its parts).
export function formatDate(value) {
  if (!value) return '—'
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium' }).format(
    new Date(year, month - 1, day),
  )
}

export function formatDateTime(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat(locale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(value),
  )
}

// "08:00:00" -> "8:00 AM"
export function formatTime(value) {
  if (!value) return '—'
  const [hours, minutes] = value.split(':').map(Number)
  return new Intl.DateTimeFormat(locale(), { timeStyle: 'short' }).format(
    new Date(2000, 0, 1, hours, minutes),
  )
}

// Exact money sums for a preview on screen (the customer's choice before signing):
// "1250.00" -> 125000 cents, added as whole numbers, so no floating-point error.
export function toCents(value) {
  const [whole, fraction = ''] = String(value ?? '0').split('.')
  const sign = whole.startsWith('-') ? -1 : 1
  return sign * (Math.abs(Number(whole)) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2)))
}

export function centsToString(cents) {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}
