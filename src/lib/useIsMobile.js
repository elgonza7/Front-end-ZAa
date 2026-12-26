import { useSyncExternalStore } from 'react'

// Mismo corte que el menú lateral (`lg` de Tailwind): por debajo de 1024 px el
// panel usa la versión de celular (barra abajo, listas y detalle).
const QUERY = '(max-width: 1023.98px)'

function subscribe(onChange) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches)
}
