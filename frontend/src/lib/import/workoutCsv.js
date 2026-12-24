import { MAX_SECONDS } from '../../utils/timedSets'
import { lbToKg } from '../../utils/units'
import { parseCsv } from '../backup/csvTrainings'

/**
 * Lee los entrenos exportados por Hevy o Strong (FR-6.12). Ninguna de las dos publica su formato: se
 * reconocen las cabeceras que llevan los ficheros reales, incluida la variante de Strong con punto y coma.
 */

/** El fichero no se puede importar. `key` es el texto que hay que enseñar, con sus `params`. */
export class WorkoutCsvError extends Error {
  constructor(key, params) {
    super(key)
    this.name = 'WorkoutCsvError'
    this.key = key
    this.params = params
  }
}

/** Kilos con dos decimales. El mismo peso da siempre el mismo número: los récords comparan por igualdad. */
export function toKg(weight, unit) {
  return unit === 'lb' ? Math.round(lbToKg(weight) * 100) / 100 : weight
}

const unitOf = (text) => (/lb/i.test(text ?? '') ? 'lb' : 'kg')

// Tres primeras letras de cada mes, en inglés y en español.
const MONTHS = { jan: 0, ene: 0, feb: 1, mar: 2, apr: 3, abr: 3, may: 4, jun: 5, jul: 6, aug: 7, ago: 7 }
Object.assign(MONTHS, { sep: 8, oct: 9, nov: 10, dec: 11, dic: 11 })

/** "28 Mar 2024, 17:29", "Mar 28, 2024, 5:29 PM" o "2024-03-28 17:29:00", en hora local. Si no, null. */
function parseLocalDate(text) {
  const month = (name) => MONTHS[name.slice(0, 3).toLowerCase()]
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/)
  let parts = match && [match[1], match[2] - 1, match[3], match[4], match[5], match[6] ?? 0]
  if (!parts) {
    match = text.match(/^(\d{1,2}) ([a-z]{3,})\.? (\d{4}),? (\d{1,2}):(\d{2})$/i)
    parts = match && [match[3], month(match[2]), match[1], match[4], match[5], 0]
  }
  if (!parts) {
    match = text.match(/^([a-z]{3,})\.? (\d{1,2}), (\d{4}),? (\d{1,2}):(\d{2})\s*([ap])m$/i)
    const hour = match && (match[4] % 12) + (match[6].toLowerCase() === 'p' ? 12 : 0)
    parts = match && [match[3], month(match[1]), match[2], hour, match[5], 0]
  }
  if (!parts || parts.includes(undefined)) return null
  const numbers = parts.map(Number)
  const date = new Date(...numbers)
  // El 31 de febrero no existe: Date lo pasaría a marzo sin avisar.
  return date.getMonth() === numbers[1] && date.getDate() === numbers[2] ? date : null
}

/** Clave de un entreno: su hora de inicio, tal y como sale en el fichero. */
function wallClockKey(date) {
  const pad = (number) => String(number).padStart(2, '0')
  const time = [date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()]
  return [date.getFullYear(), ...time.map(pad)].join('')
}

/** "1h 5m", "45m", "58s" o segundos sueltos, en minutos. */
function parseDuration(text) {
  if (/^\d+$/.test(text)) return Math.round(Number(text) / 60)
  const amount = (letter) => Number(text.match(new RegExp(`(\\d+)\\s*${letter}`, 'i'))?.[1] ?? 0)
  return Math.round(amount('h') * 60 + amount('m') + amount('s') / 60)
}

/** Número con punto o coma decimal. Vacío es 0; lo que no es un número, NaN. */
const parseNumber = (text) => Number(text.replace(',', '.'))

const HEVY_TYPES = ['warmup', 'dropset', 'failure']
const STRONG_TYPES = { W: 'warmup', D: 'dropset', F: 'failure' }

/** Cada app: cómo se reconoce y de dónde sale cada dato de una fila. `get` lee la primera columna que exista. */
const FORMATS = [
  {
    app: 'Hevy',
    columns: ['start_time', 'exercise_title', 'reps'],
    unit: (has) => (has('weight_kg') ? 'kg' : 'lb'),
    read: (get) => {
      const start = parseLocalDate(get('start_time'))
      const end = parseLocalDate(get('end_time'))
      return {
        start,
        minutes: start && end ? Math.max(0, Math.round((end - start) / 60_000)) : 0,
        notes: [get('title'), get('description')],
        exercise: get('exercise_title'),
        weight: parseNumber(get('weight_kg', 'weight_lbs')),
        type: HEVY_TYPES.includes(get('set_type')) ? get('set_type') : 'normal',
      }
    },
  },
  {
    app: 'Strong',
    columns: ['date', 'workout name', 'exercise name', 'set order', 'reps'],
    unit: (has) => {
      if (has('weight unit') || has('weight (kg)')) return 'kg'
      return has('weight (lb)') || has('weight (lbs)') ? 'lb' : null
    },
    read: (get) => {
      const order = get('set order').toUpperCase()
      const weight = parseNumber(get('weight', 'weight (kg)', 'weight (lb)', 'weight (lbs)'))
      return {
        // Las filas de descanso ("Rest Timer") y de notas no son series.
        ignored: !/^\d+$/.test(order) && !STRONG_TYPES[order],
        start: parseLocalDate(get('date')),
        minutes: parseDuration(get('duration', 'duration (sec)', 'workout duration')),
        notes: [get('workout name'), get('workout notes')],
        exercise: get('exercise name'),
        weight: toKg(weight, unitOf(get('weight unit'))),
        type: STRONG_TYPES[order] ?? 'normal',
      }
    },
  },
]

/**
 * Devuelve {app, unit, workouts, skippedSets}. `unit` es 'kg', 'lb' o null si el fichero no lo dice, y los
 * pesos van en esa unidad. Cada entreno: {key, date, minutes, notes, sets}. Una serie sin repeticiones pero
 * con tiempo (planchas, cardio) lleva `seconds`. Las que no traen ni lo uno ni lo otro, como las que solo
 * miden distancia, no se importan: `skippedSets` dice cuántas son. Una fila que no se entiende hace fallar
 * el fichero entero: es mejor que importar un historial al que le falta algo sin saberlo.
 */
export function readWorkoutCsv(text) {
  const firstLine = text.slice(0, text.search(/\r?\n|$/))
  const delimiter = firstLine.split(';').length > firstLine.split(',').length ? ';' : ','
  const [header = [], ...rows] = parseCsv(text, delimiter)
  const columns = new Map(header.map((name, index) => [name.trim().toLowerCase(), index]))
  const format = FORMATS.find((candidate) => candidate.columns.every((name) => columns.has(name)))
  if (!format) throw new WorkoutCsvError('importWorkouts.unknownFile')

  const workouts = new Map()
  let skippedSets = 0
  rows.forEach((cells, index) => {
    const get = (...names) => (cells[columns.get(names.find((name) => columns.has(name)))] ?? '').trim()
    const row = format.read(get)
    if (row.ignored) return
    const reps = parseNumber(get('reps'))
    const seconds = parseNumber(get('duration_seconds', 'seconds'))
    const rpe = parseNumber(get('rpe'))
    if (!row.start || !row.exercise || ![row.weight, reps, seconds].every(Number.isFinite)) {
      throw new WorkoutCsvError('importWorkouts.badRow', { row: index + 2 })
    }

    const key = wallClockKey(row.start)
    if (!workouts.has(key)) {
      workouts.set(key, {
        key,
        date: row.start.toISOString(),
        minutes: row.minutes,
        notes: row.notes.filter(Boolean).join('\n'),
        sets: [],
      })
    }
    const timed = Math.round(reps) <= 0
    if (timed && Math.round(seconds) <= 0) {
      skippedSets += 1
      return
    }
    workouts.get(key).sets.push({
      exercise: row.exercise,
      weight: Math.max(0, row.weight),
      reps: timed ? 0 : Math.round(reps),
      ...(timed && { seconds: Math.min(MAX_SECONDS, Math.round(seconds)) }),
      rpe: rpe >= 1 && rpe <= 10 ? rpe : undefined,
      type: row.type,
    })
  })
  return {
    app: format.app,
    unit: format.unit((name) => columns.has(name)),
    workouts: [...workouts.values()],
    skippedSets,
  }
}
