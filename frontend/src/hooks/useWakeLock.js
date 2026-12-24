import { useEffect } from 'react'

/**
 * Mantiene la pantalla encendida mientras `active`. Si el navegador no puede (o la app no va por HTTPS), no
 * hace nada. El sistema lo suelta al pasar a segundo plano: se vuelve a pedir al regresar.
 */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return undefined
    let lock = null
    let done = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (done) await lock.release()
      } catch {
        // Con poca batería, por ejemplo, el sistema lo niega. El tiempo se cuenta igual.
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      done = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release().catch(() => {})
    }
  }, [active])
}
