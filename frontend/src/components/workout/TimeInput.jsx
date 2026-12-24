import { useState } from 'react'
import { formatSeconds, secondsFromDigits } from '../../utils/timedSets'

const MAX_DIGITS = 5

/** "9" → "0:09", "90" → "0:90", "130" → "1:30": lo mismo que se ha tecleado, colocado como un reloj. */
function asClock(digits) {
  if (!digits) return ''
  const padded = digits.padStart(3, '0')
  return `${padded.slice(0, -2)}:${padded.slice(-2)}`
}

/** Campo de tiempo para el teclado numérico: se escriben solo cifras y los dos puntos salen solos. */
export function TimeInput({ seconds, onChange, label, className }) {
  // Las cifras tal y como se teclean. Al salir del campo se enseña el tiempo ya normalizado (0:90 → 1:30).
  const [digits, setDigits] = useState(null)

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={label}
      placeholder="0:00"
      value={digits === null ? (seconds > 0 ? formatSeconds(seconds) : '') : asClock(digits)}
      onFocus={(event) => event.target.select()}
      onBlur={() => setDigits(null)}
      onChange={(event) => {
        const typed = event.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITS)
        setDigits(typed)
        onChange(secondsFromDigits(typed))
      }}
      className={className}
    />
  )
}
