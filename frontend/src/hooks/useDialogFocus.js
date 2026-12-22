import { useEffect } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

// Último control con el foco fuera de un diálogo: ahí se vuelve al cerrarlo.
let lastOutsideDialog = null
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', (event) => {
    if (!event.target.closest('[role="dialog"]')) lastOutsideDialog = event.target
  })
  // En Safari un botón no recibe el foco al tocarlo. Sin esto se volvería al último campo escrito, y en el
  // móvil se abriría el teclado.
  document.addEventListener('focusout', (event) => {
    if (!event.relatedTarget && event.target === lastOutsideDialog) lastOutsideDialog = null
  })
}

function keepTabInside(event, dialog) {
  const items = [...dialog.querySelectorAll(FOCUSABLE)]
  if (items.length === 0) return
  const edge = event.shiftKey ? items[0] : items.at(-1)
  if (document.activeElement !== edge && document.activeElement !== dialog) return
  // Con el foco en el propio diálogo, Tab ya entra solo en el primer control.
  if (document.activeElement === dialog && !event.shiftKey) return
  event.preventDefault()
  ;(event.shiftKey ? items.at(-1) : items[0]).focus()
}

/**
 * Foco de teclado de un diálogo (RNF-3.09): entra al abrirlo (salvo que un campo ya lo tenga), no sale
 * con Tab y vuelve a donde estaba al cerrarlo.
 */
export function useDialogFocus(dialogRef, isOpen) {
  useEffect(() => {
    const dialog = dialogRef.current
    if (!isOpen || !dialog) return undefined
    const opener = lastOutsideDialog
    if (!dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true })

    const onKeyDown = (event) => event.key === 'Tab' && keepTabInside(event, dialog)
    dialog.addEventListener('keydown', onKeyDown)
    return () => {
      dialog.removeEventListener('keydown', onKeyDown)
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [dialogRef, isOpen])
}
