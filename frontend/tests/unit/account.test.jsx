import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '../../src/i18n'
import { AccountSection } from '../../src/components/account/AccountSection'
import { WORKOUT_SESSION_STORAGE_KEY } from '../../src/hooks/usePersistedWorkoutSession'
import { api, setAccessToken } from '../../src/lib/api'
import { LoginPage } from '../../src/pages/Login'
import { useAuthStore } from '../../src/stores/auth-store'

const json = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const click = (name) => fireEvent.click(screen.getByRole('button', { name }))
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

function fillPasswords(current, next, repeat = next) {
  type('Contraseña actual', current)
  type('Contraseña nueva', next)
  type('Repite la contraseña nueva', repeat)
}

describe('cuenta (FR-1.10 a FR-1.13)', () => {
  let fetchMock

  beforeEach(() => {
    localStorage.clear()
    setAccessToken('token-viejo')
    useAuthStore.setState({ user: { id: 7, username: 'ana' }, authNotice: undefined, authError: undefined })
    fetchMock = vi.spyOn(globalThis, 'fetch')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    setAccessToken(null)
    useAuthStore.setState({ user: null, authNotice: undefined })
  })

  it('no envía nada si la nueva es corta o no coincide al repetirla', () => {
    render(<AccountSection />)
    click(/Cambiar la contraseña/)
    fillPasswords('la-de-siempre', 'corta')
    click('Guardar')
    expect(screen.getByRole('alert')).toHaveTextContent('entre 8 y 128')

    fillPasswords('la-de-siempre', 'una-nueva-larga', 'una-nueva-lagra')
    click('Guardar')
    expect(screen.getByRole('alert')).toHaveTextContent('no coinciden')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('cambia la contraseña y sigue con el token nuevo', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { accessToken: 'token-nuevo', user: { id: 7 } }))
    render(<AccountSection />)
    click(/Cambiar la contraseña/)
    fillPasswords('la-de-siempre', 'una-nueva-larga')
    click('Guardar')

    expect(await screen.findByRole('status')).toHaveTextContent('Contraseña cambiada')
    const [url, options] = fetchMock.mock.calls[0]
    expect([url, options.method]).toEqual(['/api/auth/password', 'PUT'])
    expect(JSON.parse(options.body)).toEqual({
      currentPassword: 'la-de-siempre',
      newPassword: 'una-nueva-larga',
    })

    fetchMock.mockResolvedValueOnce(json(200, []))
    await api.getFresh('/routines')
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer token-nuevo')
  })

  it('cierra la sesión en los demás dispositivos y sigue con el token nuevo', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { accessToken: 'token-nuevo', user: { id: 7 } }))
    render(<AccountSection />)
    click(/Cerrar sesión en los demás dispositivos/)
    type('Tu contraseña', 'la-de-siempre')
    click('Cerrar las demás sesiones')

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Se ha cerrado la sesión en los demás dispositivos.',
    )
    const [url, options] = fetchMock.mock.calls[0]
    expect([url, options.method]).toEqual(['/api/auth/logout-others', 'POST'])
    expect(JSON.parse(options.body)).toEqual({ password: 'la-de-siempre' })
    expect(useAuthStore.getState().user).not.toBeNull()

    fetchMock.mockResolvedValueOnce(json(200, []))
    await api.getFresh('/routines')
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer token-nuevo')
  })

  it('la pantalla de acceso explica qué hacer si se olvida la contraseña', () => {
    render(<LoginPage />)
    expect(screen.queryByText(/--reset-password=/)).not.toBeInTheDocument()
    click('¿Has olvidado la contraseña?')
    expect(screen.getByRole('button', { name: '¿Has olvidado la contraseña?' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByText(/--reset-password=/)).toBeInTheDocument()

    // Al crear una cuenta no viene a cuento.
    fireEvent.click(screen.getByRole('tab', { name: 'Crear cuenta' }))
    expect(screen.queryByText(/--reset-password=/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '¿Has olvidado la contraseña?' })).not.toBeInTheDocument()
  })

  it('con la contraseña actual mal, lo dice y no cierra la sesión', async () => {
    fetchMock.mockResolvedValueOnce(json(403, { error: 'x', code: 'WRONG_PASSWORD' }))
    render(<AccountSection />)
    click(/Cambiar la contraseña/)
    fillPasswords('equivocada', 'una-nueva-larga')
    click('Guardar')
    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña no es correcta.')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(useAuthStore.getState().user).not.toBeNull()
  })

  it('borra la cuenta: vuelve al acceso con un aviso y no deja su entreno en el navegador', async () => {
    localStorage.setItem(`${WORKOUT_SESSION_STORAGE_KEY}.7`, '{"sessionSeconds":5}')
    localStorage.setItem(`${WORKOUT_SESSION_STORAGE_KEY}.8`, '{"sessionSeconds":9}')
    fetchMock.mockResolvedValueOnce(json(204))
    render(<AccountSection />)
    click(/Borrar la cuenta/)
    type('Tu contraseña', 'la-de-siempre')
    click('Borrar mi cuenta para siempre')

    await waitFor(() => expect(useAuthStore.getState().user).toBeNull())
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/delete-account')
    await waitFor(() => expect(localStorage.getItem(`${WORKOUT_SESSION_STORAGE_KEY}.7`)).toBeNull())
    expect(localStorage.getItem(`${WORKOUT_SESSION_STORAGE_KEY}.8`)).not.toBeNull()

    render(<LoginPage />)
    expect(screen.getByText('Tu cuenta y todos tus datos se han borrado.')).toBeInTheDocument()
  })

  it('si no se puede borrar, la cuenta sigue abierta', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    render(<AccountSection />)
    click(/Borrar la cuenta/)
    type('Tu contraseña', 'la-de-siempre')
    click('Borrar mi cuenta para siempre')
    expect(await screen.findByRole('alert')).toHaveTextContent('No se puede conectar')
    expect(useAuthStore.getState().user).not.toBeNull()
  })
})
