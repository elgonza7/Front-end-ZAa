import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

function buildSearch(current, patch) {
  const params = new URLSearchParams(current)
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined) params.delete(key)
    else params.set(key, value)
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

// En el celular, el detalle de una lista y las hojas (filtros, opciones) viven
// en la URL (?ver=…, ?hoja=…) para que el botón "Atrás" del teléfono los
// cierre en vez de salir de la pantalla. `depth` cuenta cuántos pasos se
// abrieron desde la lista, para poder volver a ella de una vez.
export function useScreenParams() {
  const navigate = useNavigate()
  const location = useLocation()
  const latest = useRef(location)
  const mounted = useRef(false)
  // Evita retroceder dos veces si se toca dos veces seguidas "Atrás".
  const closingKey = useRef(null)

  useLayoutEffect(() => {
    latest.current = location
  }, [location])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const actions = useMemo(() => {
    const depthOf = (loc) => loc.state?.screenDepth ?? 0

    function go(patch, replace) {
      const loc = latest.current
      navigate(
        { pathname: loc.pathname, search: buildSearch(loc.search, patch) },
        { replace, state: { ...loc.state, screenDepth: depthOf(loc) + (replace ? 0 : 1) } },
      )
    }

    function back(steps) {
      const loc = latest.current
      if (!mounted.current || closingKey.current === loc.key) return
      if (steps > 0) {
        closingKey.current = loc.key
        navigate(-steps)
      } else if (loc.search) {
        navigate({ pathname: loc.pathname, search: '' }, { replace: true })
      }
    }

    return {
      open: (patch) => go(patch, false),
      // Cambia lo que se ve sin sumar un paso atrás (ej. "Siguiente").
      swap: (patch) => go(patch, true),
      close: () => back(Math.min(1, depthOf(latest.current))),
      closeAll: () => back(depthOf(latest.current)),
    }
  }, [navigate])

  const params = useMemo(() => new URLSearchParams(location.search), [location.search])
  return { params, ...actions }
}

// Si lo que se estaba viendo ya no está (se borró, o lo resolvió otra persona
// del equipo), vuelve a la lista en vez de dejar un ?ver= colgado en la URL.
export function useCloseWhenMissing(missing, closeAll) {
  useEffect(() => {
    if (missing) closeAll()
  }, [missing, closeAll])
}
