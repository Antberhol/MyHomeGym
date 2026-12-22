import { Eraser, KeyRound, LogOut, MonitorX, UserX } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clearPersistedWorkoutSession } from '../../hooks/usePersistedWorkoutSession'
import { settingsRepository } from '../../repositories/settingsRepository'
import { useAuthStore } from '../../stores/auth-store'
import { ListGroup, Section } from '../design-system'
import { ActionRow } from '../settings/ActionRow'
import { PasswordForm } from './PasswordForm'

const MIN_PASSWORD = 8
const MAX_PASSWORD = 128

/** Cuenta, en Configuración: cambiar la contraseña, cerrar sesiones, borrar los datos o borrar la cuenta entera. */
export function AccountSection() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const { logout, changePassword, logoutOthers, deleteAccount } = useAuthStore.getState()
  const [open, setOpen] = useState(null)
  const [notice, setNotice] = useState('')

  const show = (sheet) => {
    setNotice('')
    setOpen(sheet)
  }

  const validateNewPassword = ({ next = '', repeat = '' }) => {
    if (next.length < MIN_PASSWORD || next.length > MAX_PASSWORD) return t('account.passwordLength')
    if (next !== repeat) return t('account.passwordsDiffer')
    return undefined
  }

  const submitNewPassword = async ({ current, next }) => {
    await changePassword({ currentPassword: current, newPassword: next })
    setOpen(null)
    setNotice(t('account.passwordChanged'))
  }

  const submitLogoutOthers = async ({ password }) => {
    await logoutOthers(password)
    setOpen(null)
    setNotice(t('account.othersLoggedOut'))
  }

  const submitDeletion = async ({ password }) => {
    await deleteAccount(password)
    clearPersistedWorkoutSession(user.id)
  }

  return (
    <Section title={t('settingsPage.account')}>
      {notice && (
        <p role="status" className="rounded-xl bg-gym-card-2 px-4 py-3 text-[15px] text-gym-text-bright">
          {notice}
        </p>
      )}
      <ListGroup>
        <ActionRow icon={KeyRound} label={t('account.changePassword')} onClick={() => show('password')} />
        <ActionRow icon={LogOut} label={t('auth.logout')} onClick={() => void logout()} />
        <ActionRow
          icon={MonitorX}
          label={t('account.logoutOthers')}
          hint={t('account.logoutOthersHint')}
          onClick={() => show('logoutOthers')}
        />
        <ActionRow
          icon={Eraser}
          danger
          label={t('settingsPage.deleteAll')}
          hint={t('settingsPage.deleteAllHint')}
          onClick={async () => {
            if (!window.confirm(t('settingsPage.deleteAllConfirm'))) return
            await settingsRepository.clearAllData()
            window.location.reload()
          }}
        />
        <ActionRow
          icon={UserX}
          danger
          label={t('account.delete')}
          hint={t('account.deleteHint')}
          onClick={() => show('delete')}
        />
      </ListGroup>

      {open === 'password' && (
        <PasswordForm
          title={t('account.changePassword')}
          submitLabel={t('common.save')}
          validate={validateNewPassword}
          onSubmit={submitNewPassword}
          onClose={() => setOpen(null)}
          fields={[
            { name: 'current', label: t('account.currentPassword'), autoComplete: 'current-password' },
            {
              name: 'next',
              label: t('account.newPassword'),
              hint: t('auth.passwordHint'),
              autoComplete: 'new-password',
            },
            { name: 'repeat', label: t('account.repeatPassword'), autoComplete: 'new-password' },
          ]}
        >
          <p className="text-[15px] text-gym-text-muted">{t('account.changePasswordInfo')}</p>
        </PasswordForm>
      )}
      {open === 'logoutOthers' && (
        <PasswordForm
          title={t('account.logoutOthers')}
          submitLabel={t('account.logoutOthersConfirm')}
          onSubmit={submitLogoutOthers}
          onClose={() => setOpen(null)}
          fields={[{ name: 'password', label: t('account.yourPassword'), autoComplete: 'current-password' }]}
        >
          <p className="text-[15px] text-gym-text-muted">{t('account.logoutOthersInfo')}</p>
        </PasswordForm>
      )}
      {open === 'delete' && (
        <PasswordForm
          title={t('account.delete')}
          submitLabel={t('account.deleteConfirm')}
          danger
          onSubmit={submitDeletion}
          onClose={() => setOpen(null)}
          fields={[{ name: 'password', label: t('account.yourPassword'), autoComplete: 'current-password' }]}
        >
          <p className="text-[15px] text-gym-text-base">{t('account.deleteInfo')}</p>
        </PasswordForm>
      )}
    </Section>
  )
}
