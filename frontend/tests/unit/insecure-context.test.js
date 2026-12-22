import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText } from '../../src/lib/copyText'
import { newId } from '../../src/lib/id'

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

/** Al entrar por http://<ip>:8080 el navegador no ofrece crypto.randomUUID ni navigator.clipboard. */
describe('uso desde otro dispositivo de la red, por HTTP (RNF-7.07)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete document.execCommand
  })

  it('crea identificadores UUID v4 aunque no exista crypto.randomUUID', () => {
    const { getRandomValues } = crypto
    vi.stubGlobal('crypto', { getRandomValues: getRandomValues.bind(crypto) })
    const ids = Array.from({ length: 500 }, newId)
    for (const id of ids) expect(id).toMatch(UUID_V4)
    expect(new Set(ids).size).toBe(500)
  })

  it('usa crypto.randomUUID cuando existe', () => {
    expect(newId()).toMatch(UUID_V4)
  })

  it('copia con el método antiguo si no hay navigator.clipboard, y no deja restos en la página', async () => {
    vi.stubGlobal('navigator', {})
    let copied
    document.execCommand = vi.fn(() => {
      copied = document.activeElement.value ?? document.querySelector('textarea').value
      return true
    })
    await expect(copyText('Sentadilla 3x5')).resolves.toBe(true)
    expect(document.execCommand).toHaveBeenCalledWith('copy')
    expect(copied).toBe('Sentadilla 3x5')
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('dice que no ha podido copiar en vez de callarse', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('sin permiso')) } })
    document.execCommand = () => false
    await expect(copyText('x')).resolves.toBe(false)
  })
})
