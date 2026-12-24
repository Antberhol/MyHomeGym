import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { importWorkouts, planImport } from '../../src/lib/import/importWorkouts'
import { db } from '../../src/lib/db'

const set = (exercise, weight, reps, type = 'normal') => ({ exercise, weight, reps, rpe: undefined, type })
const workout = (key, day, sets) => ({
  key,
  date: `2024-03-${day}T16:00:00.000Z`,
  minutes: 60,
  notes: 'Empuje',
  sets,
})
const file = {
  app: 'Hevy',
  unit: 'kg',
  skippedSets: 0,
  workouts: [
    workout('20240330170000', '30', [set('Press', 100, 5), set('Landmine Row', 40, 10)]),
    workout('20240328170000', '28', [
      set('Press', 40, 10, 'warmup'),
      set('Press', 90, 5),
      set('Landmine Row', 40, 8),
      set('Press (otro nombre)', 80, 8),
    ]),
  ],
}
const catalog = [{ id: 'press', nombre: 'Press', nombreOriginal: 'Press' }]
const choices = [
  { name: 'Press', exerciseId: 'press', group: 'pecho' },
  { name: 'Press (otro nombre)', exerciseId: 'press', group: 'pecho' },
  { name: 'Landmine Row', exerciseId: null, group: 'espalda' },
]
let sent

afterEach(() => vi.restoreAllMocks())
beforeEach(() => {
  sent = null
  vi.spyOn(db, 'getAllTrainings').mockResolvedValue([])
  vi.spyOn(db, 'getAllPerformedExercises').mockResolvedValue([])
  vi.spyOn(db, 'getAllPersonalRecords').mockResolvedValue([])
  vi.spyOn(db, 'importWorkouts').mockImplementation(async (payload) => {
    sent = payload
  })
})

describe('vista previa de la importación (RN-6.20)', () => {
  it('cuenta solo los entrenos que aún no se han importado, y sus ejercicios', () => {
    const everything = planImport(file, { userId: 7, trainings: [], exercises: catalog })
    expect(everything).toMatchObject({ known: 0, setCount: 6 })
    expect(everything.exercises.map((item) => item.name)).toEqual([
      'Press',
      'Landmine Row',
      'Press (otro nombre)',
    ])

    const again = planImport(file, {
      userId: 7,
      trainings: [{ id: 'hevy-7-20240328170000' }],
      exercises: catalog,
    })
    expect(again).toMatchObject({ known: 1, setCount: 2 })
    expect(again.workouts.map((item) => item.key)).toEqual(['20240330170000'])
    expect(again.exercises.map((item) => item.name)).toEqual(['Press', 'Landmine Row'])
  })

  it('el mismo fichero en la cuenta de otra persona no cuenta como importado', () => {
    const plan = planImport(file, {
      userId: 8,
      trainings: [{ id: 'hevy-7-20240328170000' }],
      exercises: catalog,
    })
    expect(plan.known).toBe(0)
  })
})

describe('importar entrenos de otra app (FR-6.12)', () => {
  const run = (changes = {}) => {
    const plan = planImport({ ...file, ...changes }, { userId: 7, trainings: [], exercises: catalog })
    return importWorkouts({ workouts: plan.workouts, unit: changes.unit ?? 'kg', choices })
  }

  it('guarda cada entreno con sus series numeradas por ejercicio y su volumen sin calentamientos', async () => {
    await run()
    const training = sent.trainings.find((item) => item.id === 'hevy-7-20240328170000')
    expect(training).toMatchObject({
      fecha: '2024-03-28T16:00:00.000Z',
      duracionMinutos: 60,
      notas: 'Empuje',
      completado: true,
      volumenTotal: 90 * 5 + 40 * 8 + 80 * 8,
    })
    const sets = sent.sets.filter((item) => item.entrenamientoId === training.id)
    expect(sets.every((item) => item.fecha === training.fecha)).toBe(true)
    // Los dos nombres que se han unido son el mismo ejercicio: la numeración sigue.
    expect(
      sets.filter((item) => item.ejercicioId === 'press').map((item) => [item.serieNumero, item.type]),
    ).toEqual([
      [1, 'warmup'],
      [2, 'normal'],
      [3, 'normal'],
    ])
    expect(new Set(sent.sets.map((item) => item.id)).size).toBe(6)
  })

  it('crea una sola vez cada ejercicio nuevo, con el grupo elegido', async () => {
    await run()
    expect(sent.exercises).toEqual([
      expect.objectContaining({
        nombre: 'Landmine Row',
        grupoMuscularPrimario: 'espalda',
        esPersonalizado: true,
      }),
    ])
    const rows = sent.sets.filter((item) => item.pesoUtilizado === 40 && item.type === 'normal')
    expect(rows.map((item) => item.ejercicioId)).toEqual([sent.exercises[0].id, sent.exercises[0].id])
  })

  it('trae las series por tiempo, y crea por tiempo los ejercicios que solo tienen esas', async () => {
    const hold = (exercise, seconds) => ({ ...set(exercise, 0, 0), seconds })
    const plan = planImport(
      {
        ...file,
        workouts: [
          workout('20240328170000', '28', [hold('Dead Hang', 30), set('Press', 90, 5), hold('Mixto', 20)]),
          workout('20240330170000', '30', [hold('Dead Hang', 45), set('Mixto', 0, 8)]),
        ],
      },
      { userId: 7, trainings: [], exercises: catalog },
    )

    await importWorkouts({ workouts: plan.workouts, unit: 'kg', choices: plan.exercises })

    expect(sent.exercises.map((item) => [item.nombre, item.porTiempo])).toEqual([
      ['Dead Hang', true],
      ['Mixto', undefined],
    ])
    expect(sent.sets[0]).toMatchObject({ repeticionesRealizadas: 0, duracionSegundos: 30 })
    expect(sent.sets[1]).not.toHaveProperty('duracionSegundos')
    expect(sent.records.add).toContainEqual(
      expect.objectContaining({ tipo: 'tiempo_mismo_peso', valor: 45, fecha: '2024-03-30T16:00:00.000Z' }),
    )
  })

  it('detecta los récords en el orden en que se consiguieron, no en el del fichero', async () => {
    const result = await run()
    const heaviest = sent.records.add.filter(
      (item) => item.ejercicioId === 'press' && item.tipo === 'peso_maximo',
    )
    expect(heaviest.map((item) => [item.fecha.slice(0, 10), item.valor])).toEqual([
      ['2024-03-28', 90],
      ['2024-03-30', 100],
    ])
    expect(result).toEqual({ workouts: 2, records: sent.records.add.length })
  })

  it('un récord de la app que ya se había superado antes en la otra deja de serlo', async () => {
    const later = { id: 't-app', fecha: '2026-11-16T10:00:00.000Z', volumenTotal: 400, completado: true }
    db.getAllTrainings.mockResolvedValue([later])
    db.getAllPerformedExercises.mockResolvedValue([
      {
        id: 's-app',
        entrenamientoId: 't-app',
        ejercicioId: 'press',
        pesoUtilizado: 80,
        repeticionesRealizadas: 5,
        type: 'normal',
        fecha: later.fecha,
      },
    ])
    db.getAllPersonalRecords.mockResolvedValue([
      { id: 'pr-app', ejercicioId: 'press', tipo: 'peso_maximo', valor: 80, fecha: later.fecha, detalle: '' },
    ])
    const result = await run()
    expect(sent.records.remove).toEqual(['pr-app'])
    expect(sent.records.add.some((item) => item.fecha === later.fecha && item.tipo === 'peso_maximo')).toBe(
      false,
    )
    expect(result.records).toBe(sent.records.add.filter((item) => item.fecha !== later.fecha).length)
  })

  it('pasa las libras a kilos', async () => {
    await run({ unit: 'lb' })
    expect(sent.sets.map((item) => item.pesoUtilizado)).toContain(45.36)
  })

  it('en un ejercicio asistido, el peso es la ayuda de la máquina: no cuenta como levantado', async () => {
    const assisted = {
      ...file,
      workouts: [workout('20240401170000', '31', [set('Pull Up (Assisted)', 30, 8)])],
    }
    const plan = planImport(assisted, { userId: 7, trainings: [], exercises: catalog })
    await importWorkouts({
      workouts: plan.workouts,
      unit: 'kg',
      choices: [{ name: 'Pull Up (Assisted)', exerciseId: null, group: 'espalda' }],
    })
    expect(sent.sets[0]).toMatchObject({ pesoUtilizado: 0, repeticionesRealizadas: 8 })
  })
})
