import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ImportWorkoutsSheet } from '../../src/components/settings/ImportWorkoutsSheet'
import { SessionSheet } from '../../src/components/workout/SessionSheet'
import i18n from '../../src/i18n'
import { ApiError } from '../../src/lib/api'
import { db } from '../../src/lib/db'
import { prepareImport } from '../../src/lib/import/importWorkouts'

const HEADER =
  'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE'
const STRONG = `${HEADER}
2023-01-02 18:03:22,Leg Day,1h,Squat (Barbell),1,225,5,0,0,,,
2023-01-02 18:03:22,Leg Day,1h,Landmine Row,1,45,8,0,0,,,
2023-01-02 18:03:22,Leg Day,1h,Plank,1,0,0,0,60,,,
2023-01-02 18:03:22,Leg Day,1h,Farmers Walk,1,60,0,50,0,,,
2023-01-04 18:00:00,Leg Day,1h,Squat (Barbell),1,230,5,0,0,,,`
const csv = (text) => ({ text: async () => text })
const exercises = [
  { id: 'Barbell_Squat', nombre: 'Sentadilla con barra', nombreOriginal: 'Barbell Squat' },
  { id: 'remo', nombre: 'Remo en polea', nombreOriginal: 'Cable Row' },
].map((item) => ({ ...item, grupoMuscularPrimario: 'piernas' }))

// La lista virtual no pinta nada sin alturas reales: aquí se enseñan todas las filas.
vi.mock('react-virtuoso', () => ({
  Virtuoso: ({ data, itemContent }) =>
    data.map((item, index) => <div key={item.id}>{itemContent(index, item)}</div>),
}))

let save
afterEach(() => vi.restoreAllMocks())
beforeEach(async () => {
  await i18n.changeLanguage('es')
  vi.spyOn(db, 'getAllTrainings').mockResolvedValue([])
  vi.spyOn(db, 'getAllExercisesCatalog').mockResolvedValue(exercises)
  vi.spyOn(db, 'getAllPerformedExercises').mockResolvedValue([])
  vi.spyOn(db, 'getAllPersonalRecords').mockResolvedValue([])
  save = vi.spyOn(db, 'importWorkouts').mockResolvedValue()
})

async function open(text = STRONG) {
  const plan = await prepareImport(csv(text), 7)
  const onDone = vi.fn()
  render(<ImportWorkoutsSheet plan={plan} onDone={onDone} onClose={vi.fn()} />)
  return onDone
}
const button = (name) => screen.getByRole('button', { name })

describe('importar de Hevy o Strong (AC-6.14)', () => {
  it('enseña qué se va a importar y no guarda nada hasta confirmarlo', async () => {
    await open()
    const dialog = screen.getByRole('dialog', { name: 'Importar de Strong' })
    expect(dialog).toHaveTextContent('2 entrenos nuevos')
    expect(dialog).toHaveTextContent('con 4 series')
    expect(dialog).toHaveTextContent('1 serie sin repeticiones ni tiempo')
    expect(dialog).toHaveTextContent('Sentadilla con barra')
    expect(save).not.toHaveBeenCalled()
  })

  it('si el fichero no dice la unidad, hay que elegirla antes de importar', async () => {
    const onDone = await open()
    expect(button('Importar 2 entrenos')).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: 'Libras (lb)' }))
    fireEvent.click(button('Importar 2 entrenos'))
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(save.mock.calls[0][0].sets[0].pesoUtilizado).toBe(102.06)
    expect(onDone.mock.calls[0][0]).toMatchObject({ workouts: 2 })
  })

  it('deja elegir otro ejercicio, crear uno nuevo y cambiar su grupo muscular', async () => {
    const onDone = await open()
    fireEvent.click(screen.getByRole('radio', { name: 'Kilos (kg)' }))

    fireEvent.click(button('Cambiar Landmine Row'))
    fireEvent.click(screen.getByRole('button', { name: /Remo en polea/ }))
    fireEvent.click(button('Cambiar Squat (Barbell)'))
    fireEvent.click(button('Crear como ejercicio nuevo'))
    fireEvent.change(screen.getByRole('combobox', { name: 'Grupo muscular de Squat (Barbell)' }), {
      target: { value: 'hombros' },
    })
    fireEvent.click(button('Importar 2 entrenos'))
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled())

    const sent = save.mock.calls[0][0]
    expect(sent.exercises).toEqual([
      expect.objectContaining({ nombre: 'Plank', grupoMuscularPrimario: 'core', porTiempo: true }),
      expect.objectContaining({ nombre: 'Squat (Barbell)', grupoMuscularPrimario: 'hombros' }),
    ])
    expect(sent.sets.map((set) => set.ejercicioId)).toContain('remo')
  })

  it('si falla al guardar, lo dice y se puede volver a intentar', async () => {
    const onDone = await open()
    save.mockRejectedValueOnce(new ApiError(0, 'Sin conexión con el servidor.'))
    fireEvent.click(screen.getByRole('radio', { name: 'Kilos (kg)' }))
    fireEvent.click(button('Importar 2 entrenos'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión con el servidor.')
    expect(onDone).not.toHaveBeenCalled()
    expect(button('Importar 2 entrenos')).toBeEnabled()
  })

  it('si ya estaba todo importado, lo dice y no ofrece importar', async () => {
    db.getAllTrainings.mockResolvedValue([
      { id: 'strong-7-20230102180322' },
      { id: 'strong-7-20230104180000' },
    ])
    await open()
    expect(screen.getByRole('dialog')).toHaveTextContent('ya estaban importados')
    expect(within(screen.getByRole('dialog')).queryByRole('button', { name: /^Importar/ })).toBeNull()
  })

  it('un fichero que no vale da un mensaje en el idioma de la app', async () => {
    await expect(prepareImport(csv('id,fecha\n1,2'), 7)).rejects.toThrow(
      'no es un CSV de entrenos de Hevy ni de Strong',
    )
    await expect(prepareImport(csv(`${HEADER}\nayer,A,1h,Squat,1,1,1,,,,,`), 7)).rejects.toThrow('fila 2')
  })
})

it('la ficha de una sesión enseña sus notas: ahí va el nombre que tenía en la otra app', () => {
  const training = { id: 't', fecha: '2023-01-02T17:03:22.000Z', duracionMinutos: 60, volumenTotal: 0 }
  render(
    <SessionSheet
      session={{ training: { ...training, notas: 'Leg Day\nCon prisa' }, exercises: [] }}
      nameById={new Map()}
      onClose={vi.fn()}
    />,
  )
  expect(screen.getByText(/Leg Day/)).toHaveTextContent('Con prisa')
})
