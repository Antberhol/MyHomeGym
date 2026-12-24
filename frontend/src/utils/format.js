import { formatSeconds } from './timedSets'

/** Formatos de fecha y cifras en el idioma de la interfaz. Nunca segundos ni formato americano. */

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

export function daysAgo(iso, now = new Date()) {
  return Math.round((startOfDay(now) - startOfDay(new Date(iso))) / DAY_MS)
}

/** "Hoy", "Ayer", "Hace 3 días", "12 nov" o "12 nov 2024". */
export function formatRelativeDay(iso, t, lang) {
  const diff = daysAgo(iso)
  if (diff <= 0) return t('format.today')
  if (diff === 1) return t('format.yesterday')
  if (diff < 7) return t('format.daysAgo', { count: diff })
  return formatShortDate(iso, lang)
}

/** El año solo si no es el actual: con entrenos importados, "28 mar" puede ser de hace tres años. */
function yearIfNeeded(date) {
  return date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'
}

export function formatShortDate(iso, lang) {
  const date = new Date(iso)
  return date.toLocaleDateString(lang, { day: 'numeric', month: 'short', year: yearIfNeeded(date) })
}

export function formatLongDate(iso, lang) {
  const date = new Date(iso)
  return date.toLocaleDateString(lang, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: yearIfNeeded(date),
  })
}

/** "28 dic", para el eje de las últimas semanas: ahí el año no aporta nada y no cabe. */
export function formatWeekStart(iso, lang) {
  return new Date(iso).toLocaleDateString(lang, { day: 'numeric', month: 'short' })
}

export function formatNumber(value, lang, maxDecimals = 1) {
  return Number(value ?? 0).toLocaleString(lang, { maximumFractionDigits: maxDecimals })
}

/** 2908 -> "2.908"; 12500 -> "12,5 t" para que las cifras grandes quepan. */
export function formatVolume(kg, lang) {
  if (kg >= 10000) return { value: formatNumber(kg / 1000, lang, 1), unit: 't' }
  return { value: formatNumber(kg, lang, 0), unit: 'kg' }
}

/** Lo trabajado en un ejercicio: sus kilos o, si no los hay porque va por tiempo, sus minutos y segundos. */
export function formatExerciseTotal({ volume, seconds }, lang) {
  if (volume === 0 && seconds > 0) return { value: formatSeconds(seconds), unit: '' }
  return { value: formatNumber(volume, lang, 0), unit: 'kg' }
}

export function capitalize(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text
}
