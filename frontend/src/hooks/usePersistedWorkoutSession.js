import { useEffect } from 'react'
import { useAuthStore } from '../stores/auth-store'

/** Prefijo de la clave. Cada cuenta guarda su entreno en `<prefijo>.<id de usuario>` (RN-3.13). */
export const WORKOUT_SESSION_STORAGE_KEY = 'myhomegym.activeWorkoutSession'

function storageKey(userId = useAuthStore.getState().user?.id) {
  return userId === undefined ? WORKOUT_SESSION_STORAGE_KEY : `${WORKOUT_SESSION_STORAGE_KEY}.${userId}`
}

/** Las versiones anteriores usaban una sola clave para todas las cuentas: pasa a la primera que entra. */
function adoptLegacySession(key) {
  const legacy = window.localStorage.getItem(WORKOUT_SESSION_STORAGE_KEY)
  if (key === WORKOUT_SESSION_STORAGE_KEY || legacy === null) return
  if (window.localStorage.getItem(key) === null) window.localStorage.setItem(key, legacy)
  window.localStorage.removeItem(WORKOUT_SESSION_STORAGE_KEY)
}

function readSession(key) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key))
    if (typeof parsed !== 'object' || parsed === null) return null

    return {
      selectedRoutineId: parsed.selectedRoutineId ?? '',
      setData: parsed.setData ?? {},
      sessionSeconds: Number(parsed.sessionSeconds ?? 0),
      activeExerciseIndex: Number(parsed.activeExerciseIndex ?? 0),
      freeExercisesDraft: Array.isArray(parsed.freeExercisesDraft) ? parsed.freeExercisesDraft : [],
      trainingId: parsed.trainingId ?? null,
      setClock: parsed.setClock ?? null,
    }
  } catch {
    return null
  }
}

/** Entreno en curso de la cuenta abierta, o null si no hay ninguno o no se puede leer. */
export function getPersistedWorkoutSession() {
  if (typeof window === 'undefined') return null
  const key = storageKey()
  adoptLegacySession(key)
  return readSession(key)
}

/** ¿Hay algo que recuperar en esa sesión guardada? */
export function hasSessionInProgress(session) {
  return Boolean(
    session &&
    (session.selectedRoutineId ||
      session.freeExercisesDraft.length > 0 ||
      Object.keys(session.setData).length > 0 ||
      session.sessionSeconds > 0 ||
      session.activeExerciseIndex > 0),
  )
}

/** Borra el entreno en curso de una cuenta; por defecto, de la que está abierta. */
export function clearPersistedWorkoutSession(userId) {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(storageKey(userId))
}

/** Claves de los entrenos en curso que se pueden leer, de todas las cuentas de este navegador (RN-6.14). */
export function listWorkoutSessionKeys() {
  return Object.keys(window.localStorage).filter(
    (key) => key.startsWith(WORKOUT_SESSION_STORAGE_KEY) && readSession(key) !== null,
  )
}

/** Guarda el entreno a cada cambio mientras está en marcha (`isActive`) y lo borra cuando deja de estarlo (RN-3.08). */
export function usePersistedWorkoutSession({
  isActive,
  selectedRoutineId,
  setData,
  sessionSeconds,
  activeExerciseIndex,
  freeExercisesDraft = [],
  trainingId = null,
  setClock = null,
}) {
  const userId = useAuthStore((state) => state.user?.id)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const session = {
      selectedRoutineId,
      setData,
      sessionSeconds,
      activeExerciseIndex,
      freeExercisesDraft,
      trainingId,
      setClock,
    }

    if (!isActive || !hasSessionInProgress(session)) {
      clearPersistedWorkoutSession()
      return
    }

    window.localStorage.setItem(storageKey(userId), JSON.stringify(session))
  }, [
    isActive,
    activeExerciseIndex,
    freeExercisesDraft,
    selectedRoutineId,
    sessionSeconds,
    setClock,
    setData,
    trainingId,
    userId,
  ])

  return {
    clearSession: clearPersistedWorkoutSession,
  }
}
