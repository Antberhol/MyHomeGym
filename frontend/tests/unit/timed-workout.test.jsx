import { act, fireEvent, render, renderHook, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CustomExerciseSheet } from '../../src/components/catalog/CustomExerciseSheet'
import { RoutineExerciseSheet } from '../../src/components/routines/RoutineExerciseSheet'
import { ExerciseBlock } from '../../src/components/workout/ExerciseBlock'
import { SessionSheet } from '../../src/components/workout/SessionSheet'
import { SetClockOverlay } from '../../src/components/workout/SetClockOverlay'
import { useFreeWorkoutDraft } from '../../src/hooks/useFreeWorkoutDraft'
import { useSetClock } from '../../src/hooks/useSetClock'
import i18n from '../../src/i18n'
import { subscribeWorkoutTimerFinished } from '../../src/lib/events'
import { routineItemFor, targetText } from '../../src/utils/routineTargets'
import { withRunningClock } from '../../src/utils/timedSets'

const correct = vi.fn(async () => ({}))
vi.mock('../../src/lib/correctSession', () => ({ correctSession: (...args) => correct(...args) }))

const plank = { id: 'Plank', nombre: 'Plancha', porTiempo: true }
const button = (name) => screen.getByRole('button', { name })
const START = new Date('2026-12-24T10:00:00.000Z')

beforeEach(async () => {
  await i18n.changeLanguage('es')
  vi.useFakeTimers({ now: START })
})
afterEach(() => vi.useRealTimers())

/** Un ejercicio por tiempo y su serie en marcha, guardando el estado como lo hace la página. */
function Harness({ sets, target, otherRunning = false, onStop = () => {} }) {
  const [rows, setRows] = useState(sets.map((set, index) => ({ key: String(index), type: 'normal', ...set })))
  const [running, setRunning] = useState(null)
  const cancel = () => setRunning(null)
  const change = (index, values) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...values } : row)))
  return (
    <>
      <ExerciseBlock
        exercise={plank}
        rows={rows}
        onNoteChange={() => {}}
        onChangeSet={(index, field, value) => change(index, { [field]: value })}
        onToggleDone={(index) => change(index, { done: !rows[index].done })}
        clock={{
          runningIndex: running?.index ?? null,
          busy: otherRunning,
          onStart: (index) => setRunning({ index, startedAt: Date.now() }),
          onCancel: cancel,
        }}
      />
      {running && (
        <SetClockOverlay
          name="Plancha"
          number={running.index + 1}
          startedAt={running.startedAt}
          target={target}
          onCancel={cancel}
          onStop={(seconds) => {
            onStop(running.index, seconds)
            change(running.index, { segundos: seconds, done: true })
            cancel()
          }}
        />
      )}
    </>
  )
}
const pass = (seconds) => act(() => vi.advanceTimersByTime(seconds * 1000))

describe('tabla de series por tiempo (AC-3.16)', () => {
  it('pide tiempo en vez de repeticiones, y las cifras se van colocando solas', () => {
    render(<Harness sets={[{ reps: 12, peso: 0 }]} />)
    expect(screen.queryByRole('spinbutton', { name: /Repeticiones/ })).toBeNull()
    const time = screen.getByRole('textbox', { name: 'Tiempo de la serie 1' })
    // Las repeticiones de antes no valen: sin tiempo, la serie no se puede marcar.
    expect(button('Marcar la serie 1 como hecha')).toBeDisabled()

    fireEvent.change(time, { target: { value: '9' } })
    expect(time).toHaveValue('0:09')
    fireEvent.change(time, { target: { value: '0:090' } })
    expect(time).toHaveValue('0:90')
    fireEvent.blur(time)
    expect(time).toHaveValue('1:30')
    expect(button('Marcar la serie 1 como hecha')).toBeEnabled()
  })

  it('enseña lo que se aguantó la última vez, con el peso si lo hubo', () => {
    render(
      <Harness
        sets={[
          { segundos: 0, previous: { peso: 0, reps: 0, segundos: 45 } },
          { segundos: 0, previous: { peso: 10, reps: 0, segundos: 90 } },
          { segundos: 0, previous: { peso: 0, reps: 12 } },
        ]}
      />,
    )
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell')[1].textContent)).toEqual([
      '0:45',
      '10 × 1:30',
      '0 × 12',
    ])
  })
})

describe('cronómetro de la serie (AC-3.17)', () => {
  it('cuenta con la hora real, y al parar apunta el tiempo y marca la serie', () => {
    const onStop = vi.fn()
    render(<Harness sets={[{ done: true, segundos: 30 }, {}, {}]} onStop={onStop} />)

    fireEvent.click(button('Cronometrar la serie 2'))
    pass(20)
    expect(screen.getByRole('timer')).toHaveTextContent('0:20')
    // Con el móvil bloqueado no hay "tics", pero la hora corre.
    vi.setSystemTime(new Date(+START + 75_000))
    fireEvent.click(button('Parar y apuntar la serie'))

    expect(onStop).toHaveBeenCalledWith(1, 75)
    expect(screen.getByRole('textbox', { name: 'Tiempo de la serie 2' })).toHaveValue('1:15')
    expect(button('Cronometrar la serie 3')).toBeEnabled()
  })

  it('pita una sola vez al llegar al objetivo, y sigue contando', () => {
    const beep = vi.fn()
    const unsubscribe = subscribeWorkoutTimerFinished(beep)
    render(<Harness sets={[{}]} target={30} />)
    fireEvent.click(button('Cronometrar la serie 1'))

    pass(29)
    expect(beep).not.toHaveBeenCalled()
    pass(6)
    expect(beep).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('timer')).toHaveTextContent('0:35')
    unsubscribe()
  })

  it('la pantalla no se apaga hasta llegar al objetivo, si el navegador puede', async () => {
    const release = vi.fn(async () => {})
    const request = vi.fn(async () => ({ release }))
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { wakeLock: { request } }))
    render(<Harness sets={[{}, {}]} target={30} />)
    fireEvent.click(button('Cronometrar la serie 1'))
    await act(async () => {})
    expect(request).toHaveBeenCalledWith('screen')
    expect(release).not.toHaveBeenCalled()

    pass(31)
    expect(release).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })

  it('cancelar no apunta nada', () => {
    render(<Harness sets={[{}]} />)
    fireEvent.click(button('Cronometrar la serie 1'))
    pass(10)
    fireEvent.click(button('Cancelar sin apuntar'))
    expect(screen.queryByRole('timer')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Tiempo de la serie 1' })).toHaveValue('')
  })

  it('marcar la serie a mano para su cronómetro', () => {
    render(<Harness sets={[{ segundos: 40 }]} />)
    fireEvent.click(button('Cronometrar la serie 1'))
    fireEvent.click(button('Marcar la serie 1 como hecha'))
    expect(screen.queryByRole('timer')).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Tiempo de la serie 1' })).toHaveValue('0:40')
  })

  it('con otra serie en marcha no se puede empezar, para no perder la primera', () => {
    render(<Harness sets={[{}]} otherRunning />)
    expect(button('Hay otra serie en marcha')).toBeDisabled()
  })

  it('un ejercicio de repeticiones no tiene cronómetro', () => {
    render(<ExerciseBlock exercise={{ nombre: 'Remo' }} rows={[{ key: '1', reps: 0, peso: 0 }]} />)
    expect(screen.queryByRole('button', { name: /Cronometrar/ })).toBeNull()
    expect(screen.getByRole('spinbutton', { name: 'Repeticiones de la serie 1' })).toBeInTheDocument()
  })

  it('al terminar el entreno con una serie en marcha, cuenta lo que lleva', () => {
    const clock = { key: 'bici', index: 0, startedAt: +START }
    const now = +START + 1_800_000
    expect(withRunningClock({ segundos: 0, peso: 0 }, clock, 'bici', 0, now)).toEqual({
      segundos: 1800,
      peso: 0,
    })
    expect(withRunningClock({ segundos: 5 }, clock, 'bici', 1, now)).toEqual({ segundos: 5 })
    expect(withRunningClock({ segundos: 5 }, clock, 'otra', 0, now)).toEqual({ segundos: 5 })
    expect(withRunningClock({ segundos: 5 }, null, 'bici', 0, now)).toEqual({ segundos: 5 })
  })
})

describe('objetivo de tiempo en las rutinas (AC-2.10)', () => {
  const t = i18n.getFixedT('es')

  it('al añadirlos a una rutina, cada uno llega con un objetivo de su tipo', () => {
    expect(routineItemFor(plank)).toEqual({ series: 3, segundosObjetivo: 30, descansoSegundos: 60 })
    expect(routineItemFor({ porTiempo: true, tipoEjercicio: 'cardio' })).toEqual({
      series: 1,
      segundosObjetivo: 1200,
      descansoSegundos: 60,
    })
    expect(routineItemFor({})).toEqual({ series: 3, repeticiones: '8-12', descansoSegundos: 90 })
  })

  it('se lee como tiempo; una plancha antigua guardada como "8-12" no pasa a ser de 8 a 12 segundos', () => {
    const item = { series: 3, repeticiones: '8-12', descansoSegundos: 60 }
    expect(targetText({ ...item, ejercicio: {} }, t)).toBe('3 × 8-12, descanso 60 s')
    expect(targetText({ ...item, ejercicio: plank, segundosObjetivo: 45 }, t)).toBe('3 × 45 s, descanso 60 s')
    expect(targetText({ ...item, ejercicio: plank }, t)).toBe('3 series, descanso 60 s')
  })

  it('se cambia escribiéndolo o con un atajo', () => {
    const onSave = vi.fn()
    const item = { series: 3, repeticiones: '8-12', descansoSegundos: 60, ejercicio: plank }
    render(<RoutineExerciseSheet item={item} onSave={onSave} onRemove={vi.fn()} onClose={vi.fn()} />)

    fireEvent.click(screen.getByRole('radio', { name: '45 s' }))
    fireEvent.click(button('Guardar'))
    expect(onSave).toHaveBeenLastCalledWith({ series: 3, segundosObjetivo: 45, descansoSegundos: 60 })

    fireEvent.change(screen.getByRole('textbox', { name: 'Tiempo objetivo' }), { target: { value: '130' } })
    fireEvent.click(button('Guardar'))
    expect(onSave).toHaveBeenLastCalledWith({ series: 3, segundosObjetivo: 90, descansoSegundos: 60 })
  })
})

it('un ejercicio propio se puede medir por tiempo', () => {
  const onSave = vi.fn()
  render(<CustomExerciseSheet onSave={onSave} onClose={vi.fn()} />)
  fireEvent.change(screen.getByRole('textbox', { name: 'Nombre' }), {
    target: { value: 'Sentadilla en pared' },
  })
  expect(screen.getByRole('radio', { name: 'Repeticiones' })).toBeChecked()
  fireEvent.click(screen.getByRole('radio', { name: 'Tiempo' }))
  fireEvent.click(button('Guardar'))
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ porTiempo: true }))
})

it('una sesión pasada enseña y corrige el tiempo de sus series por tiempo', () => {
  const training = { id: 't', fecha: '2026-12-10T10:00:00.000Z', duracionMinutos: 20, volumenTotal: 0 }
  const set = { ejercicioId: 'Plank', pesoUtilizado: 0, type: 'normal', repeticionesRealizadas: 0 }
  const exercises = [
    { ...set, id: 's1', serieNumero: 1, duracionSegundos: 45 },
    { ...set, id: 's2', serieNumero: 2, repeticionesRealizadas: 12 },
  ]
  render(
    <SessionSheet
      session={{ training, exercises }}
      nameById={new Map([['Plank', 'Plancha']])}
      onClose={vi.fn()}
    />,
  )
  const time = screen.getByRole('textbox', { name: 'Tiempo de la serie 1' })
  expect(time).toHaveValue('0:45')
  expect(screen.getByRole('spinbutton', { name: /^Repeticiones de la serie 2/ })).toHaveValue(12)

  fireEvent.change(time, { target: { value: '110' } })
  fireEvent.click(button('Guardar'))
  expect(correct).toHaveBeenCalledWith(training, { s1: { segundos: 70 } })
})

it('en un entreno libre llega con el tiempo de la última vez, o con las series vacías que toquen', () => {
  const latestSessions = {
    Plank: { sets: [{ serieNumero: 1, repeticionesRealizadas: 0, duracionSegundos: 50, pesoUtilizado: 5 }] },
  }
  const { result } = renderHook(() => useFreeWorkoutDraft({ latestSessions }))
  act(() => result.current.addExercise('Plank'))
  act(() => result.current.addExercise('Bicycling_Stationary', 1))
  expect(result.current.drafts.map((draft) => draft.sets)).toEqual([
    [{ reps: 0, peso: 5, segundos: 50, type: 'normal' }],
    [{ reps: 0, peso: 0, type: 'normal' }],
  ])
})

it('al parar, la serie se apunta donde toca y empieza su descanso, en rutina y en libre', () => {
  const table = { updateSetData: vi.fn(), getSetValue: () => ({ peso: 0 }) }
  const free = { drafts: [{ id: 'd1', ejercicioId: 'Plank', sets: [{ peso: 5 }] }], updateSet: vi.fn() }
  const startRest = vi.fn()
  const routineExercises = [{ id: 're1', ejercicioId: 'Plank', segundosObjetivo: 45, descansoSegundos: 60 }]
  const nameOf = () => 'Plancha'
  const { result } = renderHook(() =>
    useSetClock({ initial: null, routineExercises, table, free, nameOf, startRest }),
  )

  act(() => result.current.clockFor('re1').onStart(1))
  expect(startRest).toHaveBeenLastCalledWith(0)
  expect(result.current.runningSet).toMatchObject({ name: 'Plancha', index: 1, target: 45 })
  expect(result.current.clockFor('d1')).toMatchObject({ busy: true, runningIndex: null })
  vi.setSystemTime(+START + 50_000)
  expect(result.current.readRoutineSet('re1', 2)).toEqual({ peso: 0, segundos: 50 })
  expect(result.current.readRoutineSet('re1', 1)).toEqual({ peso: 0 })

  act(() => result.current.stop(50))
  expect(table.updateSetData.mock.calls).toEqual([
    ['re1', 2, 'segundos', 50],
    ['re1', 2, 'done', true],
  ])
  expect(startRest).toHaveBeenLastCalledWith(60)
  expect(result.current.runningSet).toBeNull()

  act(() => result.current.clockFor('d1').onStart(0))
  vi.setSystemTime(+START + 60_000)
  expect(result.current.freeDrafts()[0].sets).toEqual([{ peso: 5, segundos: 10 }])
  act(() => result.current.stop(10))
  expect(free.updateSet.mock.calls[0]).toEqual(['d1', 0, 'segundos', 10])
  expect(startRest).toHaveBeenLastCalledWith(90)
})
