import { afterEach, describe, expect, it, vi } from 'vitest'
import { invalidateCache, setAccessToken } from '../../src/lib/api'
import { finishWorkout } from '../../src/lib/finishWorkout'

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const finish = (peso) =>
  finishWorkout({
    trainingId: 'entreno-1',
    routineId: '',
    durationMinutes: 40,
    routineExercises: [],
    freeDrafts: [{ id: 'd1', ejercicioId: 'Barbell_Squat', sets: [{ reps: 5, peso, type: 'normal' }] }],
    exerciseNotes: {},
    nameOf: (id) => id,
  })

/** Servidor de mentira que guarda de verdad y puede perder la respuesta del primer guardado. */
function fakeServer({ loseFirstResponse }) {
  const store = { trainings: [], sets: [], records: [] }
  let attempts = 0
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, { method, body }) => {
    const path = url.replace('/api', '')
    if (path === '/trainings/complete') {
      attempts += 1
      const { training, sets } = JSON.parse(body)
      if (store.trainings.some((item) => item.id === training.id)) return json(409, { code: 'DUPLICATE_ID' })
      store.trainings.push(training)
      store.sets.push(...sets)
      if (loseFirstResponse && attempts === 1) throw new TypeError('Failed to fetch')
      return json(201, training)
    }
    if (path === '/personal-records/bulk') {
      store.records.push(...JSON.parse(body))
      return json(201, [])
    }
    if (path === '/personal-records') return json(200, store.records)
    if (path === '/performed-sets') return json(200, store.sets)
    if (path.startsWith('/trainings/')) return json(200, store.trainings[0])
    throw new Error(`${method} ${path} no esperado`)
  })
  return store
}

describe('terminar un entreno (RN-3.14, RNF-2.03)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    invalidateCache()
    setAccessToken(null)
  })

  it('si se pierde la respuesta y se reintenta, el entreno se guarda una sola vez', async () => {
    const store = fakeServer({ loseFirstResponse: true })
    await expect(finish(100)).rejects.toMatchObject({ status: 0 })

    // Entre medias se cambia el peso: vale lo que ya tiene el servidor, y el resumen lo refleja.
    const summary = await finish(120)

    expect(store.trainings).toHaveLength(1)
    expect(store.sets).toHaveLength(1)
    expect(summary).toMatchObject({ totalVolume: 500, setCount: 1, durationMinutes: 40 })
    // Los récords llevan la fecha del entreno guardado, que es lo que los une a su sesión (RN-4.15).
    expect(store.records.length).toBeGreaterThan(0)
    expect(store.records.every((record) => record.fecha === store.trainings[0].fecha)).toBe(true)
  })

  it('si todo va bien, guarda y resume lo que se ha escrito', async () => {
    const store = fakeServer({ loseFirstResponse: false })
    await expect(finish(100)).resolves.toMatchObject({ totalVolume: 500, setCount: 1 })
    expect(store.trainings).toHaveLength(1)
  })
})
