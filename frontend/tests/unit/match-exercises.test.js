import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { MUSCLE_GROUPS } from '../../src/constants/muscleGroups'
import { EQUIVALENTS, guessMuscleGroup, matchExercises } from '../../src/lib/import/matchExercises'

const FILES = '../backend/src/main/resources/catalog/exercises'
const catalog = readdirSync(FILES).flatMap((file) =>
  JSON.parse(readFileSync(join(FILES, file), 'utf8')).map((item) => ({
    id: item.id,
    nombre: item.nameEs,
    nombreOriginal: item.name,
  })),
)
const idOf = (name, own = []) => matchExercises([name], [...catalog, ...own])[0].exerciseId

describe('relacionar los ejercicios con el catálogo (RN-6.19)', () => {
  it('todas las equivalencias apuntan a un ejercicio que existe', () => {
    const ids = new Set(catalog.map((item) => item.id))
    expect(Object.entries(EQUIVALENTS).filter(([, id]) => !ids.has(id))).toEqual([])
  })

  it.each([
    ['Bench Press (Barbell)', 'Barbell_Bench_Press_-_Medium_Grip'],
    ['Squat (Barbell)', 'Barbell_Squat'],
    ['Deadlift (Barbell)', 'Barbell_Deadlift'],
    ['Overhead Press (Barbell)', 'Standing_Military_Press'],
    ['Pull Up', 'Pullups'],
    ['Push Up', 'Pushups'],
    ['Bench Press (Dumbbell)', 'Dumbbell_Bench_Press'],
    ['Lunge (Dumbbell)', 'Dumbbell_Lunges'],
    ['Lat Pulldown (Cable)', 'Wide-Grip_Lat_Pulldown'],
    ['Romanian Deadlift (Barbell)', 'Romanian_Deadlift'],
    ['Plank', 'Plank'],
    ['Side Plank', 'Side_Bridge'],
    ['Cycling', 'Bicycling'],
    ['Rowing Machine', 'Rowing_Stationary'],
    ['Jump Rope', 'Rope_Jumping'],
    ['Battle Ropes', 'Battling_Ropes'],
    ['Farmers Walk', 'Farmers_Walk'],
  ])('%s es %s', (name, id) => {
    expect(idOf(name)).toBe(id)
  })

  it.each([
    'Curl de Pepe',
    'Bench Press (Band)',
    'Squat (Machine)',
    'Pull Up (Assisted)',
    'Air Bike',
    'Treadmill',
  ])('no se inventa un parecido para %s', (name) => {
    expect(idOf(name)).toBeNull()
  })

  it('un ejercicio propio con ese nombre va antes que el catálogo', () => {
    const own = { id: 'propio', nombre: 'bench press (barbell)', esPersonalizado: true }
    expect(idOf('Bench Press (Barbell)', [own])).toBe('propio')
  })

  it('si dos ejercicios del catálogo se llaman igual, no elige por su cuenta', () => {
    const twins = [
      { id: 'a', nombre: 'Remo Pepe', nombreOriginal: 'Pepe Row' },
      { id: 'b', nombre: 'Remo de Pepe', nombreOriginal: 'Row Pepe' },
    ]
    expect(matchExercises(['Pepe Row'], twins)[0].exerciseId).toBeNull()
  })

  it.each([
    ['Triceps Pushdown Raro', 'triceps'],
    ['Seated Leg Curl Raro', 'piernas'],
    ['21s Bicep Curl', 'biceps'],
    ['Landmine Row', 'espalda'],
    ['Remo en punta', 'espalda'],
    ['Plate Press', 'pecho'],
    ['Wall Sit', 'piernas'],
    ['Treadmill', 'piernas'],
    ['Dead Hang', 'espalda'],
    ['Cosa rara', 'core'],
  ])('propone el grupo muscular de %s, que se puede cambiar', (name, group) => {
    expect(guessMuscleGroup(name)).toBe(group)
    expect(MUSCLE_GROUPS).toContain(group)
  })
})
