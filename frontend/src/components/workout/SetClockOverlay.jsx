import { Square, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWakeLock } from '../../hooks/useWakeLock'
import { emitWorkoutTimerFinished } from '../../lib/events'
import { everySecond } from '../../lib/everySecond'
import { formatTarget } from '../../utils/routineTargets'
import { formatSeconds, secondsSince } from '../../utils/timedSets'

/** Con un objetivo corto la pantalla no se apaga: si se apagase, no se oiría el pitido. */
const MAX_AWAKE_SECONDS = 600

/**
 * Serie por tiempo en marcha, pegada encima de la navegación como el descanso: se ve y se para desde
 * cualquier punto del entreno. Al llegar al objetivo suena, y sigue contando hasta que la paras.
 */
export function SetClockOverlay({ name, number, startedAt, target, onStop, onCancel }) {
  const { t } = useTranslation()
  const [now, setNow] = useState(startedAt)
  useEffect(() => everySecond(() => setNow(Date.now())), [])
  const elapsed = secondsSince(startedAt, now)

  const reached = target > 0 && elapsed >= target
  const alreadyReached = useRef(target > 0 && secondsSince(startedAt) >= target)
  useEffect(() => {
    // Suena al llegar, no cada vez que se vuelve a abrir la pantalla con el objetivo ya cumplido.
    if (!reached || alreadyReached.current) return
    alreadyReached.current = true
    emitWorkoutTimerFinished()
  }, [reached])
  useWakeLock(target > 0 && target <= MAX_AWAKE_SECONDS && !reached)

  return (
    <section
      aria-label={t('workout.clockRunning', { name, number })}
      className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 px-3 md:bottom-6 md:left-auto md:right-6 md:w-96"
    >
      <div className="overflow-hidden rounded-2xl border border-gym-border-2 bg-gym-black shadow-[0_-8px_24px_rgba(0,0,0,0.35)]">
        <div className="h-1 bg-gym-border">
          {target > 0 && (
            <div
              className={`h-full transition-[width] duration-1000 ease-linear ${reached ? 'bg-plate-green' : 'bg-plate-blue'}`}
              style={{ width: `${Math.min(1, elapsed / target) * 100}%` }}
            />
          )}
        </div>
        <div className="px-3 pb-5 pt-2">
          <div className="flex justify-between gap-3 text-xs font-semibold text-gym-text-muted">
            <p className="truncate">{t('workout.clockRunning', { name, number })}</p>
            {target > 0 && (
              <p className="tabular shrink-0">{t('workout.clockTarget', { time: formatTarget(target) })}</p>
            )}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <p
              role="timer"
              aria-live="off"
              className="tabular min-w-0 flex-1 font-display text-5xl font-black leading-none text-gym-text-bright"
            >
              {formatSeconds(elapsed)}
            </p>
            <button
              type="button"
              onClick={() => onStop(Math.max(1, secondsSince(startedAt)))}
              aria-label={t('workout.clockStopAria')}
              className="inline-flex h-14 items-center gap-2 rounded-xl bg-gym-text-bright px-5 text-lg font-bold text-gym-black"
            >
              <Square size={16} fill="currentColor" aria-hidden="true" /> {t('workout.clockStop')}
            </button>
            <button
              type="button"
              onClick={onCancel}
              aria-label={t('workout.clockCancel')}
              className="flex h-14 w-12 items-center justify-center rounded-xl border border-gym-border-2 text-gym-text-dim hover:bg-gym-card-2 hover:text-gym-text-bright"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
