import { calculateSetVolume } from '../utils/calculations'
import { db } from './db'
import { formatNumber } from '../utils/format'
import { formatSeconds, isTimedSet } from '../utils/timedSets'
import { newId } from './id'

/** Ejercicio con el que se guarda el récord de sesión (no pertenece a ningún ejercicio). */
export const SESSION_RECORD_EXERCISE = 'GLOBAL'

/** Récords que se comparan solo entre series con los mismos kilos, y el campo que se mira. */
const SAME_WEIGHT = [
  { tipo: 'reps_mismo_peso', field: 'repeticionesRealizadas' },
  { tipo: 'tiempo_mismo_peso', field: 'duracionSegundos' },
]
const isSameWeight = (tipo) => SAME_WEIGHT.some((item) => item.tipo === tipo)

/** Clave de la marca que bate un récord: por peso en los de repeticiones y tiempo; por tipo en el resto. */
export const recordSlot = (pr) => (isSameWeight(pr.tipo) ? `${pr.tipo}|${pr.detalle}` : pr.tipo)

function setDetail(set) {
  const amount = isTimedSet(set) ? `${set.duracionSegundos} s` : `${set.repeticionesRealizadas} reps`
  const base = `${set.pesoUtilizado}kg x ${amount}`
  return typeof set.rpe === 'number' && set.rpe > 0 ? `${base} @ RPE ${set.rpe}` : base
}

/** Clave que identifica el peso de un récord de repeticiones o de tiempo. Es un dato, no un texto para el usuario. */
const sameWeightKey = (peso) => `a ${peso}kg`

/** Peso (kg) al que se refiere un récord de repeticiones o de tiempo, leído de su clave. */
export function weightOfRecord(pr) {
  return Number(String(pr.detalle ?? '').replace(/[^\d.]/g, ''))
}

/** La marca de un récord lista para enseñar: {value, unit}. */
export function recordAmount(pr, t, lang) {
  if (!isSameWeight(pr.tipo)) {
    return { value: formatNumber(pr.valor, lang, pr.tipo === 'peso_maximo' ? 1 : 0), unit: 'kg' }
  }
  const peso = weightOfRecord(pr)
  const weight = formatNumber(peso, lang)
  if (pr.tipo === 'reps_mismo_peso') return { value: pr.valor, unit: t('progressPage.repsAt', { weight }) }
  return { value: formatSeconds(pr.valor), unit: peso > 0 ? t('progressPage.timeAt', { weight }) : '' }
}

/** Agrupa una lista en un Map según una clave (como Map.groupBy, que aún no está en todos los navegadores). */
function groupBy(items, keyOf) {
  const groups = new Map()
  for (const item of items) {
    const key = keyOf(item)
    if (groups.has(key)) groups.get(key).push(item)
    else groups.set(key, [item])
  }
  return groups
}

function bestOf(history, exerciseId, tipo, detalle) {
  return history
    .filter(
      (pr) =>
        pr.ejercicioId === exerciseId &&
        pr.tipo === tipo &&
        (detalle === undefined || pr.detalle === detalle),
    )
    .reduce((best, pr) => Math.max(best, pr.valor), 0)
}

/**
 * Récords que bate una sesión (RN-4.05 a RN-4.09). Función pura: compara las series de trabajo con
 * el historial de récords y devuelve los nuevos, **como mucho uno por ejercicio y tipo** (el mejor
 * de la sesión). Así una serie ascendente (60, 62,5 y 65 kg) cuenta como un récord, no como tres.
 * En los récords de repeticiones y de tiempo, uno por cada peso que ya se había usado antes (`previousSets`
 * son las series de sesiones anteriores).
 */
export function computeSessionRecords(
  performedSets,
  history,
  sessionVolume,
  fechaIso,
  newId,
  previousSets = [],
) {
  const record = (ejercicioId, tipo, valor, detalle) => ({
    id: newId(),
    ejercicioId,
    tipo,
    valor,
    fecha: fechaIso,
    detalle,
  })
  const workSets = performedSets.filter((set) => set.type !== 'warmup')
  const byExercise = groupBy(workSets, (set) => set.ejercicioId)
  const records = []

  for (const [exerciseId, sets] of byExercise) {
    // A igualdad de marca, se queda la primera serie que la consiguió.
    const top = (valueOf) => sets.reduce((best, set) => (valueOf(set) > valueOf(best) ? set : best), sets[0])

    const heaviest = top((set) => set.pesoUtilizado)
    if (heaviest.pesoUtilizado > bestOf(history, exerciseId, 'peso_maximo')) {
      records.push(record(exerciseId, 'peso_maximo', heaviest.pesoUtilizado, setDetail(heaviest)))
    }

    const volumeOf = (set) => calculateSetVolume(set.pesoUtilizado, set.repeticionesRealizadas)
    const biggest = top(volumeOf)
    if (volumeOf(biggest) > bestOf(history, exerciseId, 'volumen_serie')) {
      records.push(record(exerciseId, 'volumen_serie', volumeOf(biggest), setDetail(biggest)))
    }

    for (const [peso, atWeight] of groupBy(sets, (set) => set.pesoUtilizado)) {
      const key = sameWeightKey(peso)
      const previousAtWeight = previousSets.filter(
        (set) => set.ejercicioId === exerciseId && set.pesoUtilizado === peso && set.type !== 'warmup',
      )
      for (const { tipo, field } of SAME_WEIGHT) {
        const amountOf = (set) => set[field] ?? 0
        const amount = Math.max(...atWeight.map(amountOf))
        // La marca anterior con ese peso: el récord ya registrado o la mejor serie de trabajo anterior.
        const previous = Math.max(bestOf(history, exerciseId, tipo, key), ...previousAtWeight.map(amountOf))
        // La primera vez que se usa un peso no hay nada que batir: no cuenta como récord (RN-4.06, RN-4.18).
        if (previous > 0 && amount > previous) records.push(record(exerciseId, tipo, amount, key))
      }
    }
  }

  if (sessionVolume > bestOf(history, SESSION_RECORD_EXERCISE, 'volumen_total')) {
    records.push(record(SESSION_RECORD_EXERCISE, 'volumen_total', sessionVolume, ''))
  }
  return records
}

/** Registra los récords de una sesión recién guardada y devuelve cuántos son. */
export async function registerSessionRecords(performedSets, sessionVolume, fechaIso, trainingId) {
  const [history, allSets] = await Promise.all([db.getAllPersonalRecords(), db.getAllPerformedExercises()])
  // La sesión ya está guardada: sus propias series no cuentan como "anteriores".
  const previousSets = allSets.filter((set) => set.entrenamientoId !== trainingId)
  const records = computeSessionRecords(performedSets, history, sessionVolume, fechaIso, newId, previousSets)
  await db.bulkAddPersonalRecords(records)
  return records.length
}

const timeOf = (fecha) => Date.parse(fecha) || 0

/** Guarda en `groups` (grupo → clave → elemento) el elemento con el valor más alto en `field`. */
function keepBest(groups, group, key, item, field) {
  if (!groups.has(group)) groups.set(group, new Map())
  const best = groups.get(group)
  if (!best.has(key) || item[field] > best.get(key)[field]) best.set(key, item)
}

const recordKey = (pr) => [pr.ejercicioId, pr.tipo, pr.valor, pr.fecha, pr.detalle ?? ''].join('|')

/**
 * Recalcula los récords desde una sesión corregida en adelante (RN-4.15). Función pura.
 * - Los récords anteriores a esa sesión no cambian.
 * - Los récords de esa sesión y de las posteriores se rehacen en orden, como si cada sesión se
 *   acabase de guardar, con las series ya corregidas. Un récord pertenece a la sesión con su misma fecha.
 * - Un récord cuya sesión ya no existe se conserva tal cual (RI-08) y cuenta como marca a batir.
 * Devuelve los ids de los récords que dejan de valer y los nuevos; listas vacías si nada cambia.
 */
export function recomputeRecordsFrom(fromTrainingId, { trainings, sets, records }, newId) {
  const from = trainings.find((training) => training.id === fromTrainingId)
  if (!from) return { remove: [], add: [] }
  const ordered = trainings.slice().sort((a, b) => timeOf(a.fecha) - timeOf(b.fecha))
  const affected = ordered.filter((training) => timeOf(training.fecha) >= timeOf(from.fecha))
  const affectedDates = new Set(affected.map((training) => training.fecha))
  const setsOf = groupBy(sets, (set) => set.entrenamientoId)

  const stale = records.filter((pr) => affectedDates.has(pr.fecha))
  const kept = records
    .filter((pr) => !affectedDates.has(pr.fecha))
    .sort((a, b) => timeOf(a.fecha) - timeOf(b.fecha))
  const produced = []

  // Las marcas a batir, por ejercicio. Basta la mejor de cada tipo y peso: así no se repasa el historial
  // entero en cada sesión, que con años de entrenos importados tardaba segundos.
  const bestRecords = new Map()
  const bestSets = new Map()
  const addRecord = (pr) => keepBest(bestRecords, pr.ejercicioId, recordSlot(pr), pr, 'valor')
  let nextRecord = 0
  let nextTraining = 0

  for (const training of affected) {
    const when = timeOf(training.fecha)
    for (; nextRecord < kept.length && timeOf(kept[nextRecord].fecha) < when; nextRecord += 1) {
      addRecord(kept[nextRecord])
    }
    for (; timeOf(ordered[nextTraining].fecha) < when; nextTraining += 1) {
      for (const set of setsOf.get(ordered[nextTraining].id) ?? []) {
        if (set.type === 'warmup') continue
        for (const { tipo, field } of SAME_WEIGHT) {
          if (set[field] > 0) keepBest(bestSets, set.ejercicioId, `${tipo}|${set.pesoUtilizado}`, set, field)
        }
      }
    }

    const sessionSets = setsOf.get(training.id) ?? []
    const exerciseIds = [...new Set(sessionSets.map((set) => set.ejercicioId))]
    const bestOfExercises = (groups, ids) => ids.flatMap((id) => [...(groups.get(id)?.values() ?? [])])
    const sessionRecords = computeSessionRecords(
      sessionSets,
      bestOfExercises(bestRecords, [...exerciseIds, SESSION_RECORD_EXERCISE]),
      Number(training.volumenTotal ?? 0),
      training.fecha,
      newId,
      bestOfExercises(bestSets, exerciseIds),
    )
    sessionRecords.forEach(addRecord)
    produced.push(...sessionRecords)
  }

  // Si el resultado es el mismo, no se toca nada (evita borrar y crear récords iguales).
  const before = stale.map(recordKey).sort().join('\n')
  const after = produced.map(recordKey).sort().join('\n')
  if (before === after) return { remove: [], add: [] }
  return { remove: stale.map((pr) => pr.id), add: produced }
}
