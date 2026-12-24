/** Repite `tick` cada segundo y cada vez que la app vuelve a primer plano. Devuelve cómo parar. */
export function everySecond(tick) {
  const intervalId = window.setInterval(tick, 1000)
  document.addEventListener('visibilitychange', tick)
  return () => {
    window.clearInterval(intervalId)
    document.removeEventListener('visibilitychange', tick)
  }
}
