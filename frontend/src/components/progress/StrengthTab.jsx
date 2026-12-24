import { Dumbbell } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatNumber, formatShortDate } from '../../utils/format'
import { formatSeconds } from '../../utils/timedSets'
import { EmptyState, Select, Stat, StatGrid } from '../design-system'
import { TrendChart } from './TrendChart'

/** Tres cifras y la curva de `field`: el 1RM estimado o, en los ejercicios por tiempo, la serie más larga. */
function StrengthCurve({ series, field, bestLabel, format, unit, hint, lastSet }) {
  const { t, i18n } = useTranslation()
  const values = series.map((point) => point[field])
  const gain = values.at(-1) - values[0]

  return (
    <>
      <StatGrid columns={3}>
        <Stat label={bestLabel} value={format(Math.max(...values))} unit={unit} />
        <Stat label={t('progressPage.lastSet')} {...lastSet} />
        <Stat
          label={t('progressPage.change')}
          value={`${gain >= 0 ? '+' : '-'}${format(Math.abs(gain))}`}
          unit={unit}
        />
      </StatGrid>

      {series.length > 1 ? (
        <TrendChart
          data={series.map((point) => ({
            label: formatShortDate(point.date, i18n.language),
            [field]: Math.round(point[field]),
          }))}
          dataKey={field}
          unit={unit ?? ''}
          format={format}
        />
      ) : (
        <p className="text-gym-text-muted">{t('progressPage.oneSession')}</p>
      )}
      <p className="text-sm text-gym-text-muted">{hint}</p>
    </>
  )
}

/** Fuerza: el 1RM estimado de un ejercicio, o su mejor tiempo, a lo largo de los meses. */
export function StrengthTab({ data }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [selected, setSelected] = useState('')
  const options = data.trainedExercises
  const exerciseId = selected || options[0]?.id || ''

  if (!exerciseId) {
    return (
      <EmptyState
        icon={Dumbbell}
        title={t('progressPage.noStrengthTitle')}
        text={t('progressPage.noStrengthText')}
      />
    )
  }

  const { timed, series } = data.strengthSeriesFor(exerciseId)
  const last = series.at(-1)
  const weight = formatNumber(last.weight, lang)

  return (
    <div className="space-y-6">
      <Select
        label={t('progress.strength.exerciseSelector')}
        value={exerciseId}
        onChange={(event) => setSelected(event.target.value)}
      >
        {options.map((exercise) => (
          <option key={exercise.id} value={exercise.id}>
            {exercise.nombre}
          </option>
        ))}
      </Select>

      {timed ? (
        <StrengthCurve
          series={series}
          field="seconds"
          bestLabel={t('progressPage.bestTime')}
          format={formatSeconds}
          lastSet={{
            value: formatSeconds(last.seconds),
            unit: last.weight > 0 ? t('progressPage.timeAt', { weight }) : undefined,
          }}
          hint={t('progressPage.timeHint')}
        />
      ) : (
        <StrengthCurve
          series={series}
          field="oneRm"
          bestLabel={t('progressPage.best1rm')}
          format={(value) => formatNumber(value, lang, 0)}
          unit="kg"
          lastSet={{ value: weight, unit: `× ${last.reps}` }}
          hint={t('progressPage.oneRmHint')}
        />
      )}
    </div>
  )
}
