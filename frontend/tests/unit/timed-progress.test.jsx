import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LastSessionHero } from '../../src/components/brand/LastSessionHero'
import { RecordsTab } from '../../src/components/progress/RecordsTab'
import { StrengthTab } from '../../src/components/progress/StrengthTab'
import { WorkoutSummary } from '../../src/components/workout/WorkoutSummary'
import { useProgressData } from '../../src/hooks/useProgressData'
import i18n from '../../src/i18n'
import { progressRepository } from '../../src/repositories/progressRepository'

const plank = { id: 'Plank', nombre: 'Plancha', porTiempo: true }
const squat = { id: 'Squat', nombre: 'Sentadilla' }
const day = (d) => `2026-12-${String(d).padStart(2, '0')}T10:00:00.000Z`
const hold = (seconds, d, extra = {}) => ({
  id: `h${seconds}-${d}`,
  ejercicioId: 'Plank',
  entrenamientoId: `t${d}`,
  duracionSegundos: seconds,
  repeticionesRealizadas: 0,
  pesoUtilizado: 0,
  type: 'normal',
  fecha: day(d),
  ...extra,
})
const lift = (peso, reps, d, extra = {}) => ({
  ...hold(0, d),
  id: `s${peso}-${d}`,
  ejercicioId: 'Squat',
  duracionSegundos: undefined,
  repeticionesRealizadas: reps,
  pesoUtilizado: peso,
  ...extra,
})

afterEach(() => vi.restoreAllMocks())
beforeEach(() => i18n.changeLanguage('es'))

async function progressWith(sets, prs = []) {
  vi.spyOn(progressRepository, 'listBodyMeasurements').mockResolvedValue([])
  vi.spyOn(progressRepository, 'listTrainings').mockResolvedValue([])
  vi.spyOn(progressRepository, 'listPerformedExercises').mockResolvedValue(sets)
  vi.spyOn(progressRepository, 'listExercises').mockResolvedValue([plank, squat])
  vi.spyOn(progressRepository, 'listPersonalRecords').mockResolvedValue(prs)
  const now = new Date(day(24))
  const { result } = renderHook(() => useProgressData(now))
  await waitFor(() => {
    expect(result.current.exercises).toHaveLength(2)
    expect(result.current.sets).toHaveLength(sets.length)
    expect(result.current.prs).toHaveLength(prs.length)
  })
  return result.current
}

describe('Progreso → Fuerza (AC-4.11)', () => {
  it('un ejercicio por tiempo enseña su mejor tiempo, no un 1RM de 0 kg', async () => {
    const sets = [hold(45, 1), hold(75, 8), hold(60, 8), hold(200, 8, { type: 'warmup' }), hold(70, 15)]
    render(<StrengthTab data={await progressWith(sets)} />)

    expect(screen.getByText('Mejor').parentElement).toHaveTextContent('1:15')
    expect(screen.getByText('Última vez').parentElement).toHaveTextContent('1:10')
    expect(screen.getByText('Cambio').parentElement).toHaveTextContent('+0:25')
    expect(screen.queryByText('Mejor 1RM')).toBeNull()
  })

  it('un ejercicio del que solo hay calentamientos no tiene curva, y no rompe la pantalla', async () => {
    const data = await progressWith([lift(20, 10, 2, { type: 'warmup' }), lift(100, 5, 1)])
    render(<StrengthTab data={data} />)
    expect(screen.getByText('Última vez').parentElement).toHaveTextContent('100')

    const onlyWarmups = await progressWith([lift(20, 10, 2, { type: 'warmup' })])
    expect(onlyWarmups.trainedExercises).toEqual([])
  })
})

it('Progreso → Récords tiene los de tiempo, el mejor con cada peso', async () => {
  const record = (id, valor, detalle, d) => ({
    id,
    ejercicioId: 'Plank',
    tipo: 'tiempo_mismo_peso',
    valor,
    detalle,
    fecha: day(d),
  })
  const prs = [record('a', 60, 'a 0kg', 1), record('b', 90, 'a 0kg', 2), record('c', 40, 'a 10kg', 3)]
  render(<RecordsTab data={await progressWith([], prs)} />)
  fireEvent.click(screen.getByRole('radio', { name: 'Tiempo' }))

  expect(screen.getByText('1:30')).toBeInTheDocument()
  expect(screen.queryByText('1:00')).toBeNull()
  expect(screen.getByText('con 10 kg').parentElement).toHaveTextContent('0:40')
})

it('Inicio enseña una sesión de solo planchas por su tiempo, no como "0 kg"', () => {
  render(<LastSessionHero performedSets={[hold(45, 9), hold(90, 9)]} exercises={[plank]} />)
  const hero = screen.getByRole('region')
  expect(hero).toHaveTextContent('1:30')
  expect(hero).toHaveTextContent('Plancha')
  expect(hero).not.toHaveTextContent('0 kg')
  expect(hero).not.toHaveTextContent('repeticiones')
})

it('el resumen del entreno dice cuánto tiempo has hecho de cada ejercicio por tiempo', () => {
  const summary = {
    durationMinutes: 30,
    totalVolume: 500,
    setCount: 4,
    prsCreated: 0,
    exerciseNotes: [],
    byExercise: [
      { exerciseId: 'Squat', name: 'Sentadilla', volume: 500, seconds: 0, sets: 1 },
      { exerciseId: 'Plank', name: 'Plancha', volume: 0, seconds: 135, sets: 3 },
    ],
  }
  render(<WorkoutSummary summary={summary} onShare={vi.fn()} onExit={vi.fn()} />)
  const row = (name) => screen.getByText(name).closest('[class*="px-4"]')
  expect(row('Plancha')).toHaveTextContent('3 series2:15')
  expect(row('Sentadilla')).toHaveTextContent('500')
})
