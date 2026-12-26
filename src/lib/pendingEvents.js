// Aviso interno: "cambió algo pendiente" (se tomó una conversación, se cargó
// una orden…). LabLayout lo escucha para actualizar los números del menú al
// toque, sin esperar la próxima consulta automática.
const EVENT = 'zero:pending-changed'

export function notifyPendingChanged() {
  window.dispatchEvent(new Event(EVENT))
}

export function onPendingChanged(callback) {
  window.addEventListener(EVENT, callback)
  return () => window.removeEventListener(EVENT, callback)
}
