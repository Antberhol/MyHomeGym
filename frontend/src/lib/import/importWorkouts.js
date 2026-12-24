import i18n from '../../i18n'
import { sessionVolume } from '../../utils/workoutRules'
import { db } from '../db'
import { newId } from '../id'
import { recomputeRecordsFrom } from '../prs'
import { matchExercises } from './matchExercises'
import { WorkoutCsvError, readWorkoutCsv, toKg } from './workoutCsv'

const MAX_NOTES = 2000
const MAX_NAME = 160

/** En "Pull Up (Assisted)" el peso es lo que ayuda la máquina, no lo que se levanta. */
const isAssisted = (name) => /\(assisted\)/i.test(name)

/**
 * Qué se va a importar de un fichero ya leído: los entrenos nuevos, cuántos se importaron antes y a qué
 * ejercicio corresponde cada nombre. El id de un entreno sale de la app, la cuenta y su hora de inicio: así
 * volver a importar el fichero no lo repite, y dos personas del mismo servidor no se pisan (RN-6.20).
 */
export function planImport({ app, workouts }, { userId, trainings, exercises }) {
  const existing = new Set(trainings.map((training) => training.id))
  const fresh = workouts
    .map((workout) => ({ ...workout, id: `${app.toLowerCase()}-${userId}-${workout.key}` }))
    .filter((workout) => !existing.has(workout.id))
  // Cada nombre, y si todas sus series son por tiempo: si hay que crear el ejercicio, se crea así (RN-3.15).
  const timedByName = new Map()
  for (const set of fresh.flatMap((workout) => workout.sets)) {
    timedByName.set(set.exercise, set.seconds > 0 && timedByName.get(set.exercise) !== false)
  }
  return {
    workouts: fresh,
    known: workouts.length - fresh.length,
    setCount: fresh.reduce((total, workout) => total + workout.sets.length, 0),
    exercises: matchExercises([...timedByName.keys()], exercises).map((item) => ({
      ...item,
      timed: timedByName.get(item.name),
    })),
  }
}

/** Lee el fichero y prepara la vista previa. Si no se puede importar, lanza un error ya traducido (RN-6.18). */
export async function prepareImport(file, userId) {
  const text = await file.text()
  let parsed
  try {
    parsed = readWorkoutCsv(text)
  } catch (error) {
    throw error instanceof WorkoutCsvError ? new Error(i18n.t(error.key, error.params)) : error
  }
  const [trainings, catalog] = await Promise.all([db.getAllTrainings(), db.getAllExercisesCatalog()])
  const { app, unit, skippedSets } = parsed
  return { app, unit, skippedSets, catalog, ...planImport(parsed, { userId, trainings, exercises: catalog }) }
}

/** Un entreno del fichero, como lo guarda la app. Las series se numeran por ejercicio (como al terminarlo). */
function toTraining(workout, unit, idByName) {
  const counts = {}
  const sets = workout.sets.map((set, index) => {
    const ejercicioId = idByName.get(set.exercise)
    counts[ejercicioId] = (counts[ejercicioId] ?? 0) + 1
    return {
      id: `${workout.id}-${index + 1}`,
      entrenamientoId: workout.id,
      ejercicioId,
      serieNumero: counts[ejercicioId],
      repeticionesRealizadas: set.reps,
      ...(set.seconds > 0 && { duracionSegundos: set.seconds }),
      pesoUtilizado: isAssisted(set.exercise) ? 0 : toKg(set.weight, unit),
      rpe: set.rpe,
      type: set.type,
      fecha: workout.date,
    }
  })
  const training = {
    id: workout.id,
    fecha: workout.date,
    duracionMinutos: workout.minutes,
    notas: workout.notes.slice(0, MAX_NOTES) || undefined,
    completado: true,
    volumenTotal: sessionVolume(sets),
  }
  return { training, sets }
}

/**
 * Guarda los entrenos y recalcula los récords desde el más antiguo, como si cada sesión se hubiese guardado
 * en su día (RN-4.15). `choices` dice a qué ejercicio va cada nombre; con `exerciseId` null, se crea.
 * Todo viaja en una sola operación: o se guarda entero o no cambia nada.
 */
export async function importWorkouts({ workouts, unit, choices }) {
  const [trainings, sets, records] = await Promise.all([
    db.getAllTrainings(),
    db.getAllPerformedExercises(),
    db.getAllPersonalRecords(),
  ])

  const exercises = choices
    .filter((choice) => !choice.exerciseId)
    .map((choice) => ({
      id: newId(),
      nombre: choice.name.slice(0, MAX_NAME),
      grupoMuscularPrimario: choice.group,
      ...(choice.timed && { porTiempo: true }),
      esPersonalizado: true,
    }))
  const created = new Map(exercises.map((exercise) => [exercise.nombre, exercise.id]))
  const idByName = new Map(
    choices.map((choice) => [choice.name, choice.exerciseId ?? created.get(choice.name.slice(0, MAX_NAME))]),
  )

  const imported = workouts.map((workout) => toTraining(workout, unit, idByName))
  const newTrainings = imported.map((item) => item.training)
  const newSets = imported.flatMap((item) => item.sets)
  const earliest = newTrainings.reduce((first, item) => (item.fecha < first.fecha ? item : first))
  const recordChanges = recomputeRecordsFrom(
    earliest.id,
    { trainings: [...trainings, ...newTrainings], sets: [...sets, ...newSets], records },
    newId,
  )

  await db.importWorkouts({ exercises, trainings: newTrainings, sets: newSets, records: recordChanges })
  const dates = new Set(newTrainings.map((item) => item.fecha))
  return {
    workouts: newTrainings.length,
    records: recordChanges.add.filter((record) => dates.has(record.fecha)).length,
  }
}
