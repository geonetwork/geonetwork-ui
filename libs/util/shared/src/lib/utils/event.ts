/** Whether a click should use in-app navigation instead of native link behavior. */
export function isPlainPrimaryClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

/**
 * This should be called instead of event.stopPropagation()
 * to make sure that the document receives the event
 * @param event
 */
export function propagateToDocumentOnly(event: Event) {
  event.stopPropagation()

  setTimeout(() => {
    window.document.dispatchEvent(event)
  }, 0)
}
