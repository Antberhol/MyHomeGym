import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MUSCLE_GROUPS } from '../../constants/muscleGroups'
import { ApiError } from '../../lib/api'
import { importWorkouts } from '../../lib/import/importWorkouts'
import { formatShortDate } from '../../utils/format'
import { Button, Chips, ListGroup } from '../design-system'
import { ExercisePicker } from '../exercises/ExercisePicker'
import { Sheet } from '../ui/BottomSheet'

/** Un ejercicio del fichero: a cuál corresponde aquí, o el grupo muscular con el que se va a crear. */
function ExerciseRow({ choice, matched, onGroup, onChange }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-gym-text-bright">{choice.name}</p>
        {matched ? (
          <p className="text-sm text-gym-text-muted">{matched.nombre}</p>
        ) : (
          <div className="mt-1.5 flex items-center gap-2">
            <span className="text-sm font-semibold text-plate-yellow">{t('importWorkouts.isNew')}</span>
            <select
              aria-label={t('importWorkouts.groupOf', { name: choice.name })}
              value={choice.group}
              onChange={(event) => onGroup(event.target.value)}
              className="h-11 min-w-0 flex-1 rounded-lg border border-gym-border px-2 text-[15px]"
            >
              {MUSCLE_GROUPS.map((value) => (
                <option key={value} value={value}>
                  {t(`muscleGroups.${value}`)}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <Button
        variant="quiet"
        aria-label={t('importWorkouts.changeOf', { name: choice.name })}
        onClick={onChange}
      >
        {t('importWorkouts.change')}
      </Button>
    </div>
  )
}

/**
 * Vista previa de los entrenos de otra app (FR-6.12). `plan` viene de `prepareImport`. No se guarda nada hasta
 * confirmarlo: antes se ve qué entra, qué no, y a qué ejercicio va cada nombre.
 */
export function ImportWorkoutsSheet({ plan, onDone, onClose }) {
  const { t, i18n } = useTranslation()
  const [unit, setUnit] = useState(plan.unit)
  // Los nuevos primero: son los que hay que revisar. El orden no cambia mientras se eligen.
  const [choices, setChoices] = useState(() =>
    plan.exercises.slice().sort((a, b) => Boolean(a.exerciseId) - Boolean(b.exerciseId)),
  )
  const [picking, setPicking] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const exerciseById = new Map(plan.catalog.map((exercise) => [exercise.id, exercise]))
  const dates = plan.workouts.map((workout) => workout.date).sort()
  const count = plan.workouts.length

  const update = (name, changes) =>
    setChoices((current) => current.map((item) => (item.name === name ? { ...item, ...changes } : item)))
  const pick = (exerciseId) => {
    update(picking, { exerciseId })
    setPicking(null)
  }

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      onDone(await importWorkouts({ workouts: plan.workouts, unit, choices }))
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t('errors.generic'))
      setBusy(false)
    }
  }

  if (picking) {
    return (
      <ExercisePicker
        isOpen
        title={picking}
        exercises={plan.catalog}
        onPick={(exercise) => pick(exercise.id)}
        onClose={() => setPicking(null)}
        footer={
          <Button fullWidth variant="secondary" onClick={() => pick(null)}>
            {t('importWorkouts.createNew')}
          </Button>
        }
      />
    )
  }

  return (
    <Sheet
      isOpen
      onClose={onClose}
      title={t('importWorkouts.title', { app: plan.app })}
      footer={
        count > 0 && (
          <Button fullWidth size="lg" disabled={busy || !unit} onClick={save}>
            {busy ? t('importWorkouts.saving') : t('importWorkouts.confirm', { count })}
          </Button>
        )
      }
    >
      <div className="space-y-6 pb-2">
        <div className="space-y-1 text-[15px] text-gym-text-muted">
          {count > 0 ? (
            <>
              <p className="font-display text-2xl text-gym-text-bright">
                {t('importWorkouts.newWorkouts', { count })}
              </p>
              <p>
                {t('importWorkouts.range', {
                  from: formatShortDate(dates[0], i18n.language),
                  to: formatShortDate(dates.at(-1), i18n.language),
                })}{' '}
                {t('importWorkouts.sets', { count: plan.setCount })}
              </p>
              {plan.known > 0 && <p>{t('importWorkouts.known', { count: plan.known })}</p>}
              {plan.skippedSets > 0 && <p>{t('importWorkouts.skipped', { count: plan.skippedSets })}</p>}
            </>
          ) : (
            <p>{t('importWorkouts.nothingNew')}</p>
          )}
        </div>

        {count > 0 && !plan.unit && (
          <div className="space-y-2">
            <p className="font-semibold text-gym-text-bright">{t('importWorkouts.unit')}</p>
            <p className="text-sm text-gym-text-muted">{t('importWorkouts.unitHint', { app: plan.app })}</p>
            <Chips
              label={t('importWorkouts.unit')}
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'kg', label: t('importWorkouts.kg') },
                { value: 'lb', label: t('importWorkouts.lb') },
              ]}
            />
          </div>
        )}

        {choices.length > 0 && (
          <div className="space-y-2">
            <p className="font-semibold text-gym-text-bright">{t('importWorkouts.exercises')}</p>
            <p className="text-sm text-gym-text-muted">{t('importWorkouts.exercisesHint')}</p>
            <ListGroup>
              {choices.map((choice) => (
                <ExerciseRow
                  key={choice.name}
                  choice={choice}
                  matched={exerciseById.get(choice.exerciseId)}
                  onGroup={(group) => update(choice.name, { group })}
                  onChange={() => setPicking(choice.name)}
                />
              ))}
            </ListGroup>
          </div>
        )}

        {error && (
          <p role="alert" className="text-[15px] text-gym-danger">
            {error}
          </p>
        )}
      </div>
    </Sheet>
  )
}
