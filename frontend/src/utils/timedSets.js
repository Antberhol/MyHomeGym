import { elapsedSeconds } from './workoutClock'

/** Series que se miden en segundos en vez de en repeticiones (FR-3.20). Funciones puras. */

/** El mismo tope que pone el servidor: un día. */
export const MAX_SECONDS = 86_400

/** ¿Las series de este ejercicio se miden por tiempo? Lo dice el catálogo, o quien creó el ejercicio. */
export const isTimed = (exercise) => exercise?.porTiempo === true

export const isTimedSet = (set) => set.duracionSegundos > 0

/**
 * ¿Hay que enseñar el historial de un ejercicio en tiempo? Las series ya guardadas no cambian: una plancha
 * apuntada en repeticiones antes de que existieran las series por tiempo se sigue viendo en repeticiones.
 */
export function measuredByTime(exercise, sets) {
  const timed = sets.filter(isTimedSet).length
  return timed > 0 && (isTimed(exercise) || timed === sets.length)
}

/** "0:45", "1:30", "90:00". Nunca horas: "1:30:00" se confundiría con lo que se escribe en la tabla. */
export function formatSeconds(seconds) {
  const safe = Math.max(0, Math.round(seconds))
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}

/**
 * Las cifras escritas, de derecha a izquierda, son segundos y minutos: "45" → 45, "130" → 1:30 → 90.
 * Así basta el teclado numérico del móvil, que no tiene dos puntos.
 */
export function secondsFromDigits(text) {
  const digits = Number(String(text).replace(/\D/g, ''))
  return Math.min(MAX_SECONDS, Math.floor(digits / 100) * 60 + (digits % 100))
}

/** Segundos desde que se puso en marcha el cronómetro de una serie, con el mismo tope que el servidor. */
export const secondsSince = (startedAt, now = Date.now()) =>
  Math.min(MAX_SECONDS, elapsedSeconds(0, startedAt, now))

/**
 * Una serie del entreno, contando lo que lleva si es la que está en marcha: terminar el entreno en la bici sin
 * parar antes el cronómetro no pierde la serie (RN-3.16).
 */
export function withRunningClock(set, clock, key, index, now = Date.now()) {
  if (clock?.key !== key || clock.index !== index) return set
  return { ...set, segundos: Math.max(1, secondsSince(clock.startedAt, now)) }
}

/** Tiempo objetivo con su unidad: 45 → 45 s, 90 → 1:30 min, 1200 → 20 min. */
export function splitTarget(seconds) {
  if (seconds < 60) return { value: String(seconds), unit: 's' }
  return { value: seconds % 60 === 0 ? String(seconds / 60) : formatSeconds(seconds), unit: 'min' }
}

/** La serie de trabajo más larga de cada día, de la más antigua a la más reciente. */
export function bestSetsByDay(sets) {
  const byDay = new Map()
  for (const set of sets) {
    if (set.type === 'warmup' || !isTimedSet(set)) continue
    const day = set.fecha.slice(0, 10)
    if (!(byDay.get(day)?.duracionSegundos >= set.duracionSegundos)) byDay.set(day, set)
  }
  return [...byDay.values()].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
}
