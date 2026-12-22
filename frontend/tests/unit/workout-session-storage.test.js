import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  WORKOUT_SESSION_STORAGE_KEY,
  clearPersistedWorkoutSession,
  getPersistedWorkoutSession,
  listWorkoutSessionKeys,
  usePersistedWorkoutSession,
} from '../../src/hooks/usePersistedWorkoutSession'
import { useAuthStore } from '../../src/stores/auth-store'

const signIn = (id) => useAuthStore.setState({ user: { id, username: `u${id}` } })
const train = (selectedRoutineId) =>
  renderHook(
    ({ isActive }) =>
      usePersistedWorkoutSession({
        isActive,
        selectedRoutineId,
        setData: {},
        sessionSeconds: 5,
        activeExerciseIndex: 0,
        freeExercisesDraft: [],
      }),
    { initialProps: { isActive: true } },
  )

describe('entreno en curso de cada cuenta (RN-3.13)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => useAuthStore.setState({ user: null }))

  it('una cuenta no ve ni pisa el entreno a medias de otra', () => {
    signIn(1)
    train('rutina-de-ana').unmount()

    signIn(2)
    expect(getPersistedWorkoutSession()).toBeNull()
    train('rutina-de-bruno').unmount()
    clearPersistedWorkoutSession()

    signIn(1)
    expect(getPersistedWorkoutSession().selectedRoutineId).toBe('rutina-de-ana')
  })

  it('recupera el entreno guardado por una versión anterior, que no decía de quién era', () => {
    localStorage.setItem(WORKOUT_SESSION_STORAGE_KEY, JSON.stringify({ selectedRoutineId: 'antigua' }))
    signIn(1)
    expect(getPersistedWorkoutSession().selectedRoutineId).toBe('antigua')
    signIn(2)
    expect(getPersistedWorkoutSession()).toBeNull()
  })

  it('al borrar la caché se conocen los entrenos de todas las cuentas para conservarlos', () => {
    signIn(1)
    train('a').unmount()
    signIn(2)
    train('b').unmount()
    localStorage.setItem(`${WORKOUT_SESSION_STORAGE_KEY}.3`, '{dañado')
    expect(listWorkoutSessionKeys().sort()).toEqual([
      `${WORKOUT_SESSION_STORAGE_KEY}.1`,
      `${WORKOUT_SESSION_STORAGE_KEY}.2`,
    ])
  })

  it('al terminar se borra, aunque la rutina siga elegida: recargar en el resumen no lo resucita (RN-3.08)', () => {
    signIn(1)
    const { rerender } = train('rutina-de-ana')
    expect(getPersistedWorkoutSession()).not.toBeNull()
    rerender({ isActive: false })
    expect(getPersistedWorkoutSession()).toBeNull()
  })
})
