/** Copia con un campo de texto oculto: el único modo de copiar cuando la app se sirve por HTTP. */
function copyWithTextarea(text) {
  const previousFocus = document.activeElement
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    textarea.remove()
    previousFocus?.focus?.()
  }
}

/**
 * Copia un texto al portapapeles y dice si lo ha conseguido. `navigator.clipboard` solo existe en
 * contextos seguros (HTTPS o localhost); por la red local en HTTP se usa el método antiguo.
 */
export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Sin permiso o sin foco: se intenta con el método antiguo.
    }
  }
  return copyWithTextarea(text)
}
