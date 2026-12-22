import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '../../lib/api'
import { useAuthStore } from '../../stores/auth-store'
import { Button, Input } from '../design-system'
import { Sheet } from '../ui/BottomSheet'

/**
 * Hoja con un formulario de contraseñas. `fields` es una lista de {name, label, hint, autoComplete};
 * `validate` devuelve un mensaje si algo no cuadra, y `onSubmit` puede fallar con un error ya traducido.
 */
export function PasswordForm({ title, fields, submitLabel, danger, validate, onSubmit, onClose, children }) {
  const { t } = useTranslation()
  const username = useAuthStore((state) => state.user?.username)
  const [values, setValues] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const problem = validate?.(values)
    setError(problem ?? '')
    if (problem) return
    setBusy(true)
    try {
      await onSubmit(values)
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t('errors.generic'))
      setBusy(false)
    }
  }

  return (
    <Sheet
      isOpen
      onClose={onClose}
      title={title}
      footer={
        <Button
          type="submit"
          form="password-form"
          fullWidth
          size="lg"
          variant={danger ? 'danger' : 'primary'}
          disabled={busy}
        >
          {submitLabel}
        </Button>
      }
    >
      <form id="password-form" onSubmit={submit} className="space-y-4 pb-2">
        {children}
        {/* Para que el gestor de contraseñas sepa a qué cuenta corresponde lo que se escribe. */}
        <input
          type="text"
          autoComplete="username"
          value={username ?? ''}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
        />
        {fields.map(({ name, ...field }) => (
          <Input
            key={name}
            {...field}
            type="password"
            required
            value={values[name] ?? ''}
            onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
          />
        ))}
        {error && (
          <p role="alert" className="text-[15px] text-gym-danger">
            {error}
          </p>
        )}
      </form>
    </Sheet>
  )
}
