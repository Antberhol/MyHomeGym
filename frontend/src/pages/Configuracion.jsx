import { Bell, Download, FileText, History, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AccountSection } from '../components/account/AccountSection'
import { Button, Chips, ListGroup, PageHeader, Section } from '../components/design-system'
import { ActionRow } from '../components/settings/ActionRow'
import { AutoBackupRow } from '../components/settings/AutoBackupRow'
import { ImportWorkoutsSheet } from '../components/settings/ImportWorkoutsSheet'
import { useLanguage } from '../context/useLanguage'
import {
  exportAllDataJson,
  exportSummaryPdf,
  exportTrainingsCsv,
  importAllDataJson,
  importTrainingsCsv,
} from '../lib/export'
import { prepareImport } from '../lib/import/importWorkouts'
import { useLiveQuery } from '../lib/liveQuery'
import { requestNotificationPermission, sendLocalNotification } from '../lib/notifications'
import { DEFAULT_NOTIFICATION_SETTINGS, settingsRepository } from '../repositories/settingsRepository'
import { useAuthStore } from '../stores/auth-store'

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-4 py-3">
      <span>
        <span className="block font-semibold text-gym-text-bright">{label}</span>
        {hint && <span className="block text-sm text-gym-text-muted">{hint}</span>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-6 w-6 shrink-0 accent-[#2BA36B]"
      />
    </label>
  )
}

export function ConfiguracionPage() {
  const { t } = useTranslation()
  const { currentLanguage, changeLanguage } = useLanguage()
  const user = useAuthStore((state) => state.user)
  const stored = useLiveQuery(() => settingsRepository.getNotificationSettings(), [])
  const [draft, setDraft] = useState(null)
  const [status, setStatus] = useState('')
  const jsonInput = useRef(null)
  const csvInput = useRef(null)
  const otherAppInput = useRef(null)
  const statusRef = useRef(null)
  const [importPlan, setImportPlan] = useState(null)
  const notifications = draft ?? stored ?? DEFAULT_NOTIFICATION_SETTINGS

  // El aviso sale arriba y los botones están más abajo: sin esto, en el móvil no se ve.
  useEffect(() => {
    if (status) statusRef.current?.scrollIntoView?.({ block: 'center' })
  }, [status])

  const run = async (action, success) => {
    setStatus('')
    try {
      const result = await action()
      setStatus(typeof success === 'function' ? success(result) : success)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : t('settingsPage.genericError'))
    }
  }

  const updateNotifications = async (changes) => {
    const next = { ...notifications, ...changes }
    setDraft(next)
    await settingsRepository.saveNotificationSettings(next)
  }

  const onFile = (importer, success) => async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) await run(() => importer(file), success)
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settingsPage.signedInAs', { name: user?.displayName || user?.username || '' })}
      />

      {status && (
        <p
          ref={statusRef}
          role="status"
          className="rounded-xl bg-gym-card-2 px-4 py-3 text-[15px] text-gym-text-bright"
        >
          {status}
        </p>
      )}

      <Section title={t('settingsPage.language')}>
        <Chips
          label={t('settingsPage.language')}
          value={currentLanguage}
          onChange={(lang) => void changeLanguage(lang)}
          options={[
            { value: 'es', label: 'Español' },
            { value: 'en', label: 'English' },
          ]}
        />
      </Section>

      <Section title={t('settingsPage.notifications')} description={t('settingsPage.notificationsHint')}>
        <ListGroup>
          <Toggle
            label={t('settingsPage.streakWarning')}
            hint={t('settingsPage.streakWarningHint', { hour: notifications.streakWarningHour })}
            checked={notifications.streakWarningEnabled}
            onChange={(value) => void updateNotifications({ streakWarningEnabled: value })}
          />
          <label className="flex min-h-14 items-center justify-between gap-4 px-4 py-3">
            <span className="font-semibold text-gym-text-bright">{t('settingsPage.streakHour')}</span>
            <select
              value={notifications.streakWarningHour}
              onChange={(event) =>
                void updateNotifications({ streakWarningHour: Number(event.target.value) })
              }
              className="h-11 rounded-lg border border-gym-border px-3"
            >
              {Array.from({ length: 17 }, (_, index) => index + 7).map((hour) => (
                <option key={hour} value={hour}>{`${hour}:00`}</option>
              ))}
            </select>
          </label>
          <Toggle
            label={t('settingsPage.restAlert')}
            hint={t('settingsPage.restAlertHint')}
            checked={notifications.restTimerNotificationEnabled}
            onChange={(value) => void updateNotifications({ restTimerNotificationEnabled: value })}
          />
        </ListGroup>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              void run(
                async () =>
                  (await requestNotificationPermission())
                    ? t('settingsPage.permissionGranted')
                    : t('settingsPage.permissionDenied'),
                (msg) => msg,
              )
            }
          >
            <Bell size={18} /> {t('settingsPage.allow')}
          </Button>
          <Button
            variant="quiet"
            onClick={() =>
              void run(
                () => sendLocalNotification('MyHomeGym', t('settingsPage.testBody')),
                t('settingsPage.testSent'),
              )
            }
          >
            {t('settingsPage.test')}
          </Button>
        </div>
      </Section>

      <Section title={t('settingsPage.data')} description={t('settingsPage.dataHint')}>
        <ListGroup>
          <AutoBackupRow />
          <ActionRow
            icon={Download}
            label={t('settingsPage.exportJson')}
            hint={t('settingsPage.exportJsonHint')}
            onClick={() => void run(exportAllDataJson, t('settingsPage.exported'))}
          />
          <ActionRow
            icon={Upload}
            label={t('settingsPage.importJson')}
            hint={t('settingsPage.importJsonHint')}
            onClick={() => jsonInput.current?.click()}
          />
          <ActionRow
            icon={Download}
            label={t('settingsPage.exportCsv')}
            hint={t('settingsPage.exportCsvHint')}
            onClick={() => void run(exportTrainingsCsv, t('settingsPage.exported'))}
          />
          <ActionRow
            icon={Upload}
            label={t('settingsPage.importCsv')}
            onClick={() => csvInput.current?.click()}
          />
          <ActionRow
            icon={History}
            label={t('importWorkouts.open')}
            hint={t('importWorkouts.openHint')}
            onClick={() => otherAppInput.current?.click()}
          />
          <ActionRow
            icon={FileText}
            label={t('settingsPage.exportPdf')}
            hint={t('settingsPage.exportPdfHint')}
            onClick={() => void run(exportSummaryPdf, t('settingsPage.exported'))}
          />
        </ListGroup>
        <input
          ref={jsonInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={onFile(importAllDataJson, (r) =>
            t('settingsPage.importedJson', { imported: r.imported, skipped: r.skipped }),
          )}
        />
        <input
          ref={csvInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={onFile(importTrainingsCsv, (n) => t('settingsPage.importedCsv', { count: n }))}
        />
        <input
          ref={otherAppInput}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={onFile(async (file) => setImportPlan(await prepareImport(file, user.id)), '')}
        />
      </Section>

      {importPlan && (
        <ImportWorkoutsSheet
          plan={importPlan}
          onClose={() => setImportPlan(null)}
          onDone={({ workouts, records }) => {
            setImportPlan(null)
            setStatus(
              `${t('importWorkouts.done', { count: workouts })} ${t('importWorkouts.doneRecords', { count: records })}`,
            )
          }}
        />
      )}

      <AccountSection />
    </div>
  )
}
