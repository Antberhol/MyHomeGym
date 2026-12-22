import { db } from '../lib/db'

export const workoutRepository = {
  /** Guarda el entreno con todas sus series en una sola operación (RN-3.05). */
  createCompletedTraining: (training, performed) => db.saveCompletedTraining(training, performed),

  /** Un entreno ya guardado y sus series, tal como los tiene el servidor; null si no existe. */
  async getSavedTraining(trainingId) {
    const training = await db.getTrainingById(trainingId)
    if (!training) return null
    const sets = await db.getAllPerformedExercises()
    return { training, performed: sets.filter((set) => set.entrenamientoId === trainingId) }
  },
}
