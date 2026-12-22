import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, onSessionExpired, refreshSession, setAccessToken } from '../../src/lib/api'
import { useAuthStore } from '../../src/stores/auth-store'

const json = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const session = (token) => json(200, { accessToken: token, user: { id: 1, username: 'ana' } })

describe('renovar la sesión (RN-1.11, RN-1.12)', () => {
  beforeEach(() => setAccessToken('token-viejo'))

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    useAuthStore.setState({ user: null, isAuthReady: false, authError: undefined })
  })

  it.each([
    ['se corta la red', () => Promise.reject(new TypeError('Failed to fetch')), 0],
    ['el servidor falla', () => Promise.resolve(json(503)), 503],
  ])('si %s al renovar, la sesión no se da por caducada', async (_case, refreshResponse, status) => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) =>
      url.endsWith('/auth/refresh') ? refreshResponse() : Promise.resolve(json(401)),
    )
    const expired = vi.fn()
    const unsubscribe = onSessionExpired(expired)
    await expect(api.getFresh('/routines')).rejects.toMatchObject({ status })
    expect(expired).not.toHaveBeenCalled()
    unsubscribe()
  })

  it('solo una pestaña renueva a la vez: la petición va dentro de un bloqueo compartido', async () => {
    const steps = []
    vi.stubGlobal('navigator', {
      locks: {
        request: async (name, task) => {
          steps.push(`bloquea ${name}`)
          const result = await task()
          steps.push('libera')
          return result
        },
      },
    })
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      steps.push('renueva')
      return session('token-nuevo')
    })
    await expect(refreshSession()).resolves.toMatchObject({ accessToken: 'token-nuevo' })
    expect(steps).toEqual(['bloquea myhomegym.refresh', 'renueva', 'libera'])
  })

  it('al abrir la app con el servidor apagado, lo explica en vez de enseñar el acceso sin más', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    await useAuthStore.getState().restoreSession()
    expect(useAuthStore.getState()).toMatchObject({ user: null, isAuthReady: true })
    expect(useAuthStore.getState().authError).toMatch(/No se puede conectar/)
  })

  it('al abrir la app sin sesión no enseña ningún error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(401))
    await useAuthStore.getState().restoreSession()
    expect(useAuthStore.getState()).toMatchObject({ user: null, isAuthReady: true, authError: undefined })
  })
})
