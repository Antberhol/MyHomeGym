import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../../src/i18n'
import { OnboardingWizard } from '../../src/components/profile/OnboardingWizard'
import { Sheet } from '../../src/components/ui/BottomSheet'
import { profileRepository } from '../../src/repositories/profileRepository'

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

describe('asistente inicial (AC-1.10)', () => {
  beforeEach(() => {
    vi.spyOn(profileRepository, 'upsertProfile').mockResolvedValue('p1')
    vi.spyOn(profileRepository, 'createBodyMeasurement').mockResolvedValue('m1')
  })
  afterEach(() => vi.restoreAllMocks())

  it('con una altura en metros no avanza y dice qué corregir, en el idioma de la app', async () => {
    render(<OnboardingWizard />)
    fireEvent.change(screen.getByLabelText('Altura (cm)'), { target: { value: '1.75' } })
    next()
    expect(await screen.findByText(/entre 80 y 250 cm/)).toBeInTheDocument()
    expect(screen.getByLabelText('Altura (cm)')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Altura (cm)'), { target: { value: '175' } })
    next()
    expect(await screen.findByLabelText('Cintura (cm, opcional)')).toBeInTheDocument()
  })

  it('con datos correctos enseña el IMC y guarda una sola vez aunque se pulse dos veces', async () => {
    render(<OnboardingWizard />)
    next()
    await screen.findByLabelText('Cintura (cm, opcional)')
    next()
    const start = await screen.findByRole('button', { name: 'Empezar' })
    expect(screen.getByText('24.22')).toBeInTheDocument()
    fireEvent.click(start)
    fireEvent.click(start)
    await waitFor(() => expect(profileRepository.createBodyMeasurement).toHaveBeenCalled())
    expect(profileRepository.upsertProfile).toHaveBeenCalledTimes(1)
  })
})

describe('foco del teclado en los diálogos (RNF-3.09)', () => {
  const dialog = (isOpen) => (
    <>
      <button type="button">Abrir</button>
      <Sheet isOpen={isOpen} onClose={() => {}} title="Editar">
        <button type="button">Primero</button>
        <button type="button">Último</button>
      </Sheet>
    </>
  )

  it('entra en el diálogo, no se sale con Tab y vuelve al botón que lo abrió', () => {
    const { rerender } = render(dialog(false))
    screen.getByText('Abrir').focus()
    rerender(dialog(true))
    expect(screen.getByRole('dialog')).toHaveFocus()

    screen.getByText('Último').focus()
    fireEvent.keyDown(document.activeElement, { key: 'Tab' })
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement, { key: 'Tab', shiftKey: true })
    expect(screen.getByText('Último')).toHaveFocus()

    rerender(dialog(false))
    expect(screen.getByText('Abrir')).toHaveFocus()
  })

  it('si el botón que lo abre no recibe el foco (Safari), no vuelve a un campo anterior', () => {
    const { rerender } = render(dialog(false))
    screen.getByText('Abrir').focus()
    screen.getByText('Abrir').blur()
    rerender(dialog(true))
    rerender(dialog(false))
    expect(screen.getByText('Abrir')).not.toHaveFocus()
  })

  it('respeta el campo que ya tiene el foco al abrirse', () => {
    render(
      <Sheet isOpen onClose={() => {}} title="Nueva">
        <input aria-label="Nombre" autoFocus />
      </Sheet>,
    )
    expect(screen.getByLabelText('Nombre')).toHaveFocus()
  })
})
