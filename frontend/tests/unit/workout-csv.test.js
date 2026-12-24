import { describe, expect, it } from 'vitest'
import { readWorkoutCsv, toKg } from '../../src/lib/import/workoutCsv'

// Ficheros inventados con las cabeceras reales de cada app: nunca exportaciones de nadie.
const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Empuje","28 Mar 2024, 17:29","28 Mar 2024, 18:34","Buen día, ""pesado""
Segunda línea","Bench Press (Barbell)",,"",0,"warmup",40,10,,,
"Empuje","28 Mar 2024, 17:29","28 Mar 2024, 18:34","Buen día, ""pesado""
Segunda línea","Bench Press (Barbell)",,"",1,"normal",82.5,8,,,8.5
"Empuje","28 Mar 2024, 17:29","28 Mar 2024, 18:34","Buen día, ""pesado""
Segunda línea","Plank",,"",0,"normal",,,,60,
"Tirón","30 Mar 2024, 09:05","30 Mar 2024, 09:50","","Pull Up",,"",0,"failure",,12,,,`

const STRONG = `Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE
2023-01-02 18:03:22,"Leg Day",1h 5m,"Squat (Barbell)",W,60.0,5.0,0,0.0,"","Con prisa",
2023-01-02 18:03:22,"Leg Day",1h 5m,"Squat (Barbell)",1,100.0,5.0,0,0.0,"","Con prisa",9
2023-01-02 18:03:22,"Leg Day",1h 5m,"Squat (Barbell)",Rest Timer,0,0,0,120.0,"","",
2023-01-02 18:03:22,"Leg Day",1h 5m,"Squat (Barbell)",D,80.0,10.0,0,0.0,"","Con prisa",`

const STRONG_NEW = `Workout #;Date;Workout Name;Duration (sec);Exercise Name;Set Order;Weight (lb);Reps;RPE;Distance (meters);Seconds;Notes;Workout Notes
1;2025-05-06 07:30:00;Mañana;2700;Deadlift (Barbell);1;225,5;5;;;;;
1;2025-05-06 07:30:00;Mañana;2700;Deadlift (Barbell);F;225,5;7;;;;;`

const local = (...parts) => new Date(...parts).toISOString()
const hevyRow = (changes = {}) => {
  const row = {
    title: 'A',
    start_time: '28 Mar 2024, 17:29',
    end_time: '28 Mar 2024, 18:00',
    exercise_title: 'Squat (Barbell)',
    set_type: 'normal',
    weight_kg: '100',
    reps: '5',
    rpe: '',
    ...changes,
  }
  return `${Object.keys(row).join(',')}\n${Object.values(row)
    .map((value) => `"${value}"`)
    .join(',')}`
}

describe('leer un CSV de Hevy (RN-6.16, RN-6.17)', () => {
  it('agrupa las filas en entrenos, con su hora local, duración, título y descripción', () => {
    const { app, unit, workouts } = readWorkoutCsv(HEVY)
    expect([app, unit, workouts.length]).toEqual(['Hevy', 'kg', 2])
    expect(workouts[0]).toMatchObject({
      key: '20240328172900',
      date: local(2024, 2, 28, 17, 29),
      minutes: 65,
      notes: 'Empuje\nBuen día, "pesado"\nSegunda línea',
    })
    expect(workouts[0].sets).toEqual([
      { exercise: 'Bench Press (Barbell)', weight: 40, reps: 10, rpe: undefined, type: 'warmup' },
      { exercise: 'Bench Press (Barbell)', weight: 82.5, reps: 8, rpe: 8.5, type: 'normal' },
      { exercise: 'Plank', weight: 0, reps: 0, seconds: 60, rpe: undefined, type: 'normal' },
    ])
    expect(workouts[1].notes).toBe('Tirón')
    expect(workouts[1].sets).toEqual([
      { exercise: 'Pull Up', weight: 0, reps: 12, rpe: undefined, type: 'failure' },
    ])
  })

  it('cuenta aparte las series que no dicen ni repeticiones ni tiempo: las que solo miden distancia', () => {
    const row = (changes) => hevyRow({ reps: '', duration_seconds: '', distance_km: '0.05', ...changes })
    const distanceOnly = readWorkoutCsv(row({}))
    expect(distanceOnly.skippedSets).toBe(1)
    expect(distanceOnly.workouts[0].sets).toEqual([])
    expect(readWorkoutCsv(row({ duration_seconds: '1800' }))).toMatchObject({
      skippedSets: 0,
      workouts: [{ sets: [{ reps: 0, seconds: 1800 }] }],
    })
    expect(readWorkoutCsv(HEVY).skippedSets).toBe(0)
  })

  it('si una serie trae repeticiones y tiempo, mandan las repeticiones', () => {
    const [set] = readWorkoutCsv(hevyRow({ duration_seconds: '40' })).workouts[0].sets
    expect(set).toMatchObject({ reps: 5 })
    expect(set).not.toHaveProperty('seconds')
  })

  it('reconoce las libras por la cabecera', () => {
    expect(readWorkoutCsv(hevyRow().replace('weight_kg', 'weight_lbs')).unit).toBe('lb')
  })

  it.each([
    ['28 mar. 2024, 17:29', [2024, 2, 28, 17, 29]],
    ['5 ene 2025, 9:05', [2025, 0, 5, 9, 5]],
    ['Dec 5, 2025, 5:48 PM', [2025, 11, 5, 17, 48]],
    ['Dec 5, 2025, 12:10 AM', [2025, 11, 5, 0, 10]],
    ['2024-03-28 17:29:00', [2024, 2, 28, 17, 29]],
  ])('entiende la fecha %s', (text, parts) => {
    expect(readWorkoutCsv(hevyRow({ start_time: text, end_time: '' })).workouts[0].date).toBe(local(...parts))
  })
})

describe('leer un CSV de Strong (RN-6.16, RN-6.17)', () => {
  it('lee el formato clásico, que no dice en qué unidad está', () => {
    const { app, unit, workouts, skippedSets } = readWorkoutCsv(STRONG)
    expect([app, unit, skippedSets]).toEqual(['Strong', null, 0])
    expect(workouts).toHaveLength(1)
    expect(workouts[0]).toMatchObject({
      key: '20230102180322',
      date: local(2023, 0, 2, 18, 3, 22),
      minutes: 65,
      notes: 'Leg Day\nCon prisa',
    })
    expect(workouts[0].sets.map((set) => [set.type, set.weight, set.reps, set.rpe])).toEqual([
      ['warmup', 60, 5, undefined],
      ['normal', 100, 5, 9],
      ['dropset', 80, 10, undefined],
    ])
  })

  it('lee los segundos de una plancha', () => {
    const { workouts } = readWorkoutCsv(`${STRONG}
2023-01-02 18:03:22,"Leg Day",1h 5m,"Plank",1,0.0,0.0,0,75.0,"","Con prisa",`)
    expect(workouts[0].sets.at(-1)).toMatchObject({ exercise: 'Plank', reps: 0, seconds: 75 })
  })

  it('lee el formato nuevo, con punto y coma, coma decimal y la unidad en la cabecera', () => {
    const { unit, workouts } = readWorkoutCsv(STRONG_NEW)
    expect(unit).toBe('lb')
    expect(workouts[0]).toMatchObject({ minutes: 45, notes: 'Mañana' })
    expect(workouts[0].sets.map((set) => [set.type, set.weight])).toEqual([
      ['normal', 225.5],
      ['failure', 225.5],
    ])
  })

  it('pasa a kilos las filas que traen su propia unidad', () => {
    const { unit, workouts } = readWorkoutCsv(
      `Date;Workout Name;Exercise Name;Set Order;Weight;Weight Unit;Reps;Workout Duration
2019-01-02 18:00:00;A;Squat (Barbell);1;100;lbs;5;45m
2019-01-02 18:00:00;A;Squat (Barbell);2;50;kg;5;45m`,
    )
    expect(unit).toBe('kg')
    expect(workouts[0].minutes).toBe(45)
    expect(workouts[0].sets.map((set) => set.weight)).toEqual([45.36, 50])
  })
})

describe('ficheros que no se pueden importar (RN-6.18)', () => {
  const failure = (text) => {
    try {
      readWorkoutCsv(text)
    } catch (error) {
      return [error.key, error.params]
    }
    return null
  }

  it('dice que no es de Hevy ni de Strong', () => {
    expect(failure('id,rutinaId,fecha\n1,,2026-11-01')[0]).toBe('importWorkouts.unknownFile')
    expect(failure('')[0]).toBe('importWorkouts.unknownFile')
  })

  it.each([
    ['una fecha que no lo es', { start_time: 'ayer' }],
    ['una fecha imposible', { start_time: '31 Feb 2024, 10:00' }],
    ['un peso que no es un número', { weight_kg: 'mucho' }],
    ['unas repeticiones que no son un número', { reps: 'x' }],
    ['un tiempo que no es un número', { duration_seconds: 'un rato' }],
    ['una serie sin ejercicio', { exercise_title: ' ' }],
  ])('con %s no se importa nada y dice en qué fila está', (_, changes) => {
    expect(failure(hevyRow(changes))).toEqual(['importWorkouts.badRow', { row: 2 }])
  })
})

it('pasa libras a kilos con dos decimales, siempre igual', () => {
  expect([toKg(225, 'lb'), toKg(45, 'lb'), toKg(82.5, 'kg')]).toEqual([102.06, 20.41, 82.5])
})
