import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatLongDate, formatShortDate, formatWeekStart } from '../../src/utils/format'

describe('fechas con año solo cuando hace falta (RN-4.17)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 23, 12))
  })
  afterEach(() => vi.useRealTimers())

  const day = (year) => new Date(year, 2, 28, 17).toISOString()

  it('las de este año van sin él', () => {
    expect(formatShortDate(day(2026), 'es')).toBe('28 mar')
    expect(formatLongDate(day(2026), 'es')).toBe('sábado, 28 de marzo')
  })

  it('las de otros años lo llevan, en los dos idiomas', () => {
    expect(formatShortDate(day(2024), 'es')).toBe('28 mar 2024')
    expect(formatShortDate(day(2024), 'en')).toBe('Mar 28, 2024')
    expect(formatLongDate(day(2024), 'es')).toBe('jueves, 28 de marzo de 2024')
  })

  it('el gráfico de semanas recientes no lo lleva nunca: en enero no cabría', () => {
    expect(formatWeekStart(day(2025), 'es')).toBe('28 mar')
  })
})
