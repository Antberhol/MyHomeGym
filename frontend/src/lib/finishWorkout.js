import { workoutRepository } from '../repositories/workoutRepository'
import { buildPerformedSets, sessionVolume, summarizeByExercise } from '../utils/workoutRules'
import { ApiError } from './api'
import { newId } from './id'
import { registerSessionRecords } from './prs'

/**
 * Guarda el entreno, o lo recupera si un intento anterior sí llegó al servidor pero se perdió la
 * respuesta (RN-3.14). Lo que vale entonces es lo que tiene el servidor.
 */
async function saveOnce(training, performed) {
  try {
    await workoutRepository.createCompletedTraining(training, performed)
    return { training, performed }
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== 'DUPLICATE_ID') throw error
    const saved = await workoutRepository.getSavedTraining(training.id)
    if (!saved) throw error
    return saved
  }
}

/**
 * Guarda el entreno terminado con sus series (en una sola operación, RN-3.05), registra los récords
 * (RN-4.05 a RN-4.08) y devuelve el resumen que se enseña al usuario. `trainingId` debe ser el mismo
 * en todos los intentos de guardar un mismo entreno: así reintentar nunca lo duplica.
 */
export async function finishWorkout({
  trainingId,
  routineId,
  durationMinutes,
  notes,
  manualVolume,
  routineExercises,
  readRoutineSet,
  freeDrafts,
  isTimed,
  exerciseNotes,
  nameOf,
}) {
  const now = new Date().toISOString()
  const typedSets = buildPerformedSets({
    routineExercises,
    readRoutineSet,
    freeDrafts,
    isTimed,
    trainingId,
    now,
    newId,
  })
  const typedVolume = typedSets.length > 0 ? sessionVolume(typedSets) : Number(manualVolume ?? 0)

  const { training, performed } = await saveOnce(
    {
      id: trainingId,
      rutinaId: routineId || undefined,
      fecha: now,
      duracionMinutos: durationMinutes,
      notas: notes,
      completado: true,
      volumenTotal: typedVolume,
    },
    typedSets,
  )
  const totalVolume = training.volumenTotal

  // El entreno ya está guardado: un fallo al registrar récords no debe anularlo ni invitar a repetirlo.
  let prsCreated = 0
  try {
    prsCreated = await registerSessionRecords(performed, totalVolume, training.fecha, trainingId)
  } catch {
    // Los récords se pueden recalcular más adelante; el entreno manda.
  }

  return {
    durationMinutes: training.duracionMinutos,
    totalVolume,
    setCount: performed.length,
    prsCreated,
    performed,
    byExercise: summarizeByExercise(performed, nameOf),
    exerciseNotes: Object.entries(exerciseNotes)
      .filter(([, note]) => note.trim())
      .map(([exerciseId, note]) => ({ exerciseId, name: nameOf(exerciseId), note: note.trim() })),
  }
}
