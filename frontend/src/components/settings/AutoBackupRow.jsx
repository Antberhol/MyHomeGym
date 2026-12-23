import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../lib/db'
import { useLiveQuery } from '../../lib/liveQuery'
import { formatRelativeDay } from '../../utils/format'

/** Cómo van las copias que hace solo el servidor (RN-6.23). Restaurarlas se hace en él, no desde aquí. */
export function AutoBackupRow() {
  const { t, i18n } = useTranslation()
  const status = useLiveQuery(() => db.getAutoBackup(), [])
  if (!status) return null

  const { enabled, last, failed } = status
  // Al mediodía: a medianoche, según la zona horaria, el día podría ser el anterior.
  const when = last && formatRelativeDay(`${last}T12:00:00`, t, i18n.language)
  const hint = () => {
    if (!enabled) return t('autoBackup.off')
    if (failed) return t('autoBackup.failed')
    return last ? t('autoBackup.hint') : t('autoBackup.soon')
  }
  const Icon = failed ? ShieldAlert : ShieldCheck

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Icon size={20} className={failed ? 'text-gym-danger' : 'text-gym-text-dim'} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-gym-text-bright">{t('autoBackup.title')}</p>
        <p
          role={failed ? 'alert' : undefined}
          className={`text-sm ${failed ? 'text-gym-danger' : 'text-gym-text-muted'}`}
        >
          {hint()}
        </p>
      </div>
      {(when || failed) && (
        <span className="shrink-0 text-sm font-semibold text-gym-text-base">
          {when ?? t('autoBackup.none')}
        </span>
      )}
    </div>
  )
}
