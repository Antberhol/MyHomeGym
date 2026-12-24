import { useState } from 'react'
import { withRunningClock } from '../utils/timedSets'

const DEFAULT_REST = 90

/**
 * Cronómetro de una serie por tiempo (FR-3.21). Guarda qué serie está en marcha y desde qué hora, no los
 * segundos: así sigue bien aunque el móvil se bloquee, se cambie de pantalla o se recargue la app (RN-3.16).
 * Solo hay uno a la vez. `key` es el id del ejercicio dentro de la rutina o del entreno libre.
 * `startRest(segundos)` empieza el descanso al parar la serie, y con 0 corta el que hubiera.
 */
export function useSetClock({ initial, routineExercises, table, free, nameOf, startRest }) {
  const [running, setRunning] = useState(initial)
  const cancel = () => setRunning(null)

  /** La serie en marcha, con lo que hace falta para enseñarla; o null. */
  const describe = () => {
    if (!running) return null
    const item = routineExercises.find((candidate) => candidate.id === running.key)
    const exercise = item ?? free.drafts.find((candidate) => candidate.id === running.key)
    return exercise
      ? { ...running, item, name: nameOf(exercise.ejercicioId), target: item?.segundosObjetivo }
      : null
  }
  const runningSet = describe()

  /** Apunta el tiempo de la serie en marcha, la da por hecha y empieza el descanso. */
  const stop = (seconds) => {
    const { key, index, item } = runningSet
    const save = (field, value) =>
      item ? table.updateSetData(key, index + 1, field, value) : free.updateSet(key, index, field, value)
    save('segundos', seconds)
    save('done', true)
    cancel()
    startRest(item?.descansoSegundos || DEFAULT_REST)
  }

  return {
    running,
    runningSet,
    stop,
    cancel,
    /** Al quitar un ejercicio, o una de sus series: las demás se mueven y apuntaría en la que no es. */
    cancelFor: (key) => running?.key === key && cancel(),
    /** Lo que necesita la tarjeta de un ejercicio para poner en marcha sus series. */
    clockFor: (key) => ({
      runningIndex: running?.key === key ? running.index : null,
      busy: running !== null && running.key !== key,
      onStart: (index) => {
        startRest(0)
        setRunning({ key, index, startedAt: Date.now() })
      },
      onCancel: cancel,
    }),
    /** Las series que se van a guardar al terminar, contando lo que lleva la que está en marcha. */
    readRoutineSet: (key, serie) => withRunningClock(table.getSetValue(key, serie), running, key, serie - 1),
    freeDrafts: () =>
      free.drafts.map((draft) => ({
        ...draft,
        sets: draft.sets.map((set, index) => withRunningClock(set, running, draft.id, index)),
      })),
  }
}
