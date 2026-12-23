import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AutoBackupRow } from '../../src/components/settings/AutoBackupRow'
import i18n from '../../src/i18n'
import { db } from '../../src/lib/db'

const day = (daysAgo) => {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
const show = async (status) => {
  vi.spyOn(db, 'getAutoBackup').mockResolvedValue(status)
  render(<AutoBackupRow />)
  await vi.waitFor(() => expect(db.getAutoBackup).toHaveBeenCalled())
}

describe('estado de las copias del servidor, en Configuración (RN-6.23)', () => {
  beforeEach(() => i18n.changeLanguage('es'))
  afterEach(() => vi.restoreAllMocks())

  it('dice de cuándo es la última', async () => {
    await show({ enabled: true, last: day(0), failed: false })
    expect(await screen.findByText('Hoy')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('si la última ha fallado, avisa y dice de cuándo es la que queda', async () => {
    await show({ enabled: true, last: day(3), failed: true })
    expect(await screen.findByRole('alert')).toHaveTextContent('ha fallado')
    expect(screen.getByText('Hace 3 días')).toBeInTheDocument()
  })

  it('si falla y no queda ninguna, no se inventa una fecha', async () => {
    await show({ enabled: true, failed: true })
    expect(await screen.findByRole('alert')).toHaveTextContent('ha fallado')
    expect(screen.getByText('Ninguna')).toBeInTheDocument()
  })

  it('recién instalada, dice que se hará en unos minutos', async () => {
    await show({ enabled: true, failed: false })
    expect(await screen.findByText(/en unos minutos/)).toBeInTheDocument()
  })

  it('desactivadas, lo dice sin alarmar', async () => {
    await show({ enabled: false, failed: false })
    expect(await screen.findByText(/desactivadas/)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
