import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../src/i18n'
import { buildSummary } from '../../src/lib/backup/pdfSummary'
import { computeSessionRecords, recomputeRecordsFrom } from '../../src/lib/prs'
import { formatWorkoutToCSV, formatWorkoutToText } from '../../src/utils/clipboard'
import {
  bestSetsByDay,
  formatSeconds,
  isTimed,
  measuredByTime,
  secondsFromDigits,
  splitTarget,
} from '../../src/utils/timedSets'
import {
  buildPerformedSets,
  prefillSets,
  summarizeByExercise,
  updateRoutineSet,
} from '../../src/utils/workoutRules'

const correctTraining = vi.fn(async () => ({}))
const data = { trainings: [], sets: [], records: [] }
vi.mock('../../src/lib/db', () => ({
  db: {
    getAllTrainings: async () => data.trainings,
    getAllPerformedExercises: async () => data.sets,
    getAllPersonalRecords: async () => data.records,
    correctTraining: (...args) => correctTraining(...args),
  },
}))
const { correctSession } = await import('../../src/lib/correctSession')

let n = 0
const newId = () => `id${(n += 1)}`
const day = (d) => `2026-12-${String(d).padStart(2, '0')}T10:00:00.000Z`
const hold = (duracionSegundos, pesoUtilizado = 0, extra = {}) => ({
  ejercicioId: 'Plank',
  serieNumero: 1,
  repeticionesRealizadas: 0,
  duracionSegundos,
  pesoUtilizado,
  type: 'normal',
  ...extra,
})

describe('escribir y leer tiempos', () => {
  it('las cifras entran por la derecha, como en un microondas', () => {
    expect(['', '4', '45', '130', '1:30', '3000', '90', '000'].map(secondsFromDigits)).toEqual([
      0, 4, 45, 90, 90, 1800, 90, 0,
    ])
  })

  it('no pasa de un día por muchas cifras que se escriban', () => {
    expect(secondsFromDigits('99999999')).toBe(86_400)
  })

  it('se enseñan como minutos y segundos', () => {
    expect([5, 45, 90, 600, 5400].map(formatSeconds)).toEqual(['0:05', '0:45', '1:30', '10:00', '90:00'])
  })

  it('el objetivo de una rutina se lee en segundos o en minutos', () => {
    expect([45, 90, 1200].map(splitTarget)).toEqual([
      { value: '45', unit: 's' },
      { value: '1:30', unit: 'min' },
      { value: '20', unit: 'min' },
    ])
  })
})

describe('qué se mide por tiempo', () => {
  const plank = { id: 'Plank', porTiempo: true }

  it('lo dice el ejercicio', () => {
    expect([plank, { porTiempo: false }, {}, undefined].map(isTimed)).toEqual([true, false, false, false])
  })

  it('el historial se enseña en tiempo si lo tiene; las planchas antiguas apuntadas en repeticiones, no', () => {
    const reps = { repeticionesRealizadas: 10, pesoUtilizado: 0 }
    expect(measuredByTime(plank, [reps, hold(30)])).toBe(true)
    expect(measuredByTime(plank, [reps])).toBe(false)
    expect(measuredByTime(plank, [])).toBe(false)
    // Un ejercicio de repeticiones con una serie suelta por tiempo sigue siendo de repeticiones.
    expect(measuredByTime({}, [reps, hold(30)])).toBe(false)
    expect(measuredByTime({}, [hold(30)])).toBe(true)
  })

  it('la mejor serie de cada día es la más larga, sin calentamientos ni series sin tiempo', () => {
    const sets = [
      hold(40, 0, { fecha: day(2) }),
      hold(90, 0, { fecha: day(1), type: 'warmup' }),
      hold(60, 0, { fecha: day(1) }),
      hold(50, 5, { fecha: day(1) }),
      { repeticionesRealizadas: 10, pesoUtilizado: 0, fecha: day(1) },
    ]
    expect(bestSetsByDay(sets).map((set) => set.duracionSegundos)).toEqual([60, 40])
  })
})

describe('series por tiempo en el entreno (RN-3.15)', () => {
  const plank = { id: 're1', ejercicioId: 'Plank', series: 2, repeticiones: '8-12' }
  const build = (sets, timed) =>
    buildPerformedSets({
      routineExercises: [],
      freeDrafts: [{ ejercicioId: 'Plank', sets }],
      isTimed: () => timed,
      trainingId: 't1',
      now: day(1),
      newId,
    })

  it('se precargan con los segundos de la última vez', () => {
    const latest = { Plank: { sets: [hold(45, 10)] } }
    expect(prefillSets([plank], latest)).toEqual({
      're1-1': { reps: 0, peso: 10, segundos: 45, type: 'normal' },
      're1-2': { reps: 0, peso: 0, type: 'normal' },
    })
  })

  it('los segundos se escriben sin tocar lo demás', () => {
    const set = updateRoutineSet({ peso: 10, reps: 0, done: true }, {}, 'segundos', 50)
    expect(set).toMatchObject({ peso: 10, segundos: 50, done: true })
    expect(updateRoutineSet(set, {}, 'peso', 12)).toMatchObject({ peso: 12, segundos: 50 })
  })

  it('se guardan con segundos y cero repeticiones', () => {
    const [saved, ...rest] = build([{ reps: 0, peso: 10, segundos: 45 }], true)
    expect(rest).toEqual([])
    expect(saved).toMatchObject({ repeticionesRealizadas: 0, duracionSegundos: 45, pesoUtilizado: 10 })
  })

  it('las repeticiones precargadas de antes no se cuelan: sin tiempo no hay serie', () => {
    expect(build([{ reps: 12, peso: 0 }], true)).toEqual([])
  })

  it('un ejercicio de repeticiones no guarda segundos', () => {
    expect(build([{ reps: 12, peso: 0, segundos: 30 }], false)[0]).not.toHaveProperty('duracionSegundos')
  })

  it('el resumen suma el tiempo de trabajo de cada ejercicio', () => {
    const sets = [hold(45), hold(60), hold(20, 0, { type: 'warmup' })]
    expect(summarizeByExercise(sets, () => 'Plancha')).toEqual([
      { exerciseId: 'Plank', name: 'Plancha', volume: 0, seconds: 105, sets: 3 },
    ])
  })
})

describe('récord de tiempo (RN-4.18)', () => {
  const records = (sets, history = [], previous = []) =>
    computeSessionRecords(sets, history, 0, day(9), newId, previous)

  it('cuenta la serie más larga con cada peso, si supera la anterior con ese peso', () => {
    const history = [{ ejercicioId: 'Plank', tipo: 'peso_maximo', valor: 10 }]
    const previous = [hold(45), hold(30, 10)]
    expect(records([hold(50), hold(60), hold(25, 10)], history, previous)).toEqual([
      {
        id: expect.any(String),
        ejercicioId: 'Plank',
        tipo: 'tiempo_mismo_peso',
        valor: 60,
        fecha: day(9),
        detalle: 'a 0kg',
      },
    ])
  })

  it('la primera vez, un empate y un calentamiento no son récord', () => {
    expect(records([hold(60)])).toEqual([])
    expect(records([hold(45)], [], [hold(45)])).toEqual([])
    expect(records([hold(90, 0, { type: 'warmup' })], [], [hold(45)])).toEqual([])
  })

  it('el récord ya registrado también hay que batirlo', () => {
    const history = [{ ejercicioId: 'Plank', tipo: 'tiempo_mismo_peso', valor: 80, detalle: 'a 0kg' }]
    expect(records([hold(70)], history, [hold(45)])).toEqual([])
  })

  it('más peso que nunca es récord de peso, con el tiempo en el detalle', () => {
    const [record] = records([hold(75, 24, { rpe: 9 })])
    expect(record).toMatchObject({ tipo: 'peso_maximo', valor: 24, detalle: '24kg x 75 s @ RPE 9' })
  })

  it('al corregir una sesión se rehace el de las siguientes', () => {
    const trainings = [1, 2, 3].map((d) => ({ id: `t${d}`, fecha: day(d), volumenTotal: 0 }))
    const sets = [40, 90, 60].map((seconds, index) =>
      hold(seconds, 0, { id: `s${index + 1}`, entrenamientoId: `t${index + 1}`, fecha: day(index + 1) }),
    )
    const typo = [
      {
        id: 'r',
        ejercicioId: 'Plank',
        tipo: 'tiempo_mismo_peso',
        valor: 90,
        fecha: day(2),
        detalle: 'a 0kg',
      },
    ]
    sets[1].duracionSegundos = 50

    const { remove, add } = recomputeRecordsFrom('t2', { trainings, sets, records: typo }, newId)

    expect(remove).toEqual(['r'])
    expect(add.map((pr) => [pr.fecha, pr.valor])).toEqual([
      [day(2), 50],
      [day(3), 60],
    ])
  })
})

describe('corregir una serie por tiempo (FR-3.19)', () => {
  beforeEach(() => {
    correctTraining.mockClear()
    data.trainings = [{ id: 't1', fecha: day(1), volumenTotal: 0 }]
    data.sets = [
      hold(45, 0, { id: 's1', entrenamientoId: 't1', fecha: day(1) }),
      {
        ...hold(0, 50, { id: 's2', entrenamientoId: 't1', fecha: day(1) }),
        duracionSegundos: undefined,
        repeticionesRealizadas: 5,
      },
    ]
  })

  it('cambia sus segundos y manda solo lo que toca a cada serie', async () => {
    await correctSession(data.trainings[0], { s1: { segundos: 70 }, s2: { reps: '6' } })

    expect(correctTraining.mock.calls[0][1].sets).toStrictEqual([
      { id: 's1', pesoUtilizado: 0, repeticionesRealizadas: 0, duracionSegundos: 70 },
      { id: 's2', pesoUtilizado: 50, repeticionesRealizadas: 6 },
    ])
  })
})

describe('compartir y exportar tiempos', () => {
  const t = i18n.getFixedT('es')
  const session = {
    date: day(1),
    routineName: 'Core',
    durationMinutes: 20,
    totalVolumeKg: 250,
    exercises: [
      {
        name: 'Plancha',
        sets: [
          { weight: 0, reps: 0, seconds: 90 },
          { weight: 10, reps: 0, seconds: 45 },
        ],
      },
      { name: 'Remo', sets: [{ weight: 50, reps: 5 }] },
    ],
  }

  it('el texto dice cuánto se aguantó, con el peso solo si lo hubo', () => {
    const text = formatWorkoutToText(session, t, 'es')
    expect(text).toContain('- Plancha: 1:30, 10x0:45')
    expect(text).toContain('- Remo: 50x5')
  })

  it('el CSV lleva los segundos en su propia columna, la última', () => {
    const [header, plank, , row] = formatWorkoutToCSV(session, t).split('\n')
    expect(header.split(',').at(-1)).toBe('Segundos')
    expect(plank.split(',').slice(3)).toEqual(['1', '0', '0', '20', '250', '90'])
    expect(row.split(',').slice(3)).toEqual(['1', '50', '5', '20', '250', ''])
  })

  it('el PDF enseña el récord en minutos y segundos', () => {
    const sections = buildSummary(
      {
        profile: null,
        trainings: [],
        measurements: [],
        routines: [],
        exercises: [{ id: 'Plank', nombre: 'Plancha' }],
        prs: [
          { ejercicioId: 'Plank', tipo: 'tiempo_mismo_peso', valor: 90, detalle: 'a 0kg', fecha: day(1) },
          { ejercicioId: 'Plank', tipo: 'tiempo_mismo_peso', valor: 60, detalle: 'a 10kg', fecha: day(2) },
        ],
      },
      t,
      'es',
    )
    const rows = sections.find((section) => section.title === t('pdf.records')).rows
    expect(rows.map((row) => row[2])).toEqual(['1:00 con 10 kg', '1:30'])
  })
})
