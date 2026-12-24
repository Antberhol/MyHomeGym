import { isTimed, splitTarget } from './timedSets'

/** Objetivo de repeticiones y de tiempo de un ejercicio recién añadido a una rutina (FR-2.12). */
export const DEFAULT_REPS = '8-12'
const isCardio = (exercise) => exercise?.tipoEjercicio === 'cardio'
export const defaultSeconds = (exercise) => (isCardio(exercise) ? 1200 : 30)

/** Atajos de tiempo: una plancha se cuenta en segundos; una bici, en minutos. */
export const timePresets = (exercise) => (isCardio(exercise) ? [600, 1200, 1800, 2700] : [20, 30, 45, 60, 90])

/** Series, objetivo y descanso con los que un ejercicio entra en una rutina. */
export function routineItemFor(exercise) {
  if (!isTimed(exercise)) return { series: 3, repeticiones: DEFAULT_REPS, descansoSegundos: 90 }
  return {
    series: isCardio(exercise) ? 1 : 3,
    segundosObjetivo: defaultSeconds(exercise),
    descansoSegundos: 60,
  }
}

export function formatTarget(seconds) {
  const { value, unit } = splitTarget(seconds)
  return `${value} ${unit}`
}

/** "3 × 8-12, descanso 90 s", "3 × 45 s, descanso 60 s" o, por tiempo y sin objetivo, "3 series, descanso 60 s". */
export function targetText(item, t) {
  const values = { series: item.series, rest: item.descansoSegundos }
  if (!isTimed(item.ejercicio)) {
    return t('workout.target', { ...values, reps: item.repeticiones ?? DEFAULT_REPS })
  }
  if (!item.segundosObjetivo) return t('workout.targetOpen', values)
  return t('workout.target', { ...values, reps: formatTarget(item.segundosObjetivo) })
}
