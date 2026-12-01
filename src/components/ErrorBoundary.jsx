import { Component } from 'react'
import { getAuthRole } from '../api/client.js'

// Adonde mandamos al usuario al tocar "Volver al inicio": su panel según el
// rol logueado, o la landing si no hay sesión — nunca la misma pantalla rota.
function safeHomePath() {
  const role = getAuthRole()
  if (role === 'admin') return '/admin'
  if (role === 'lab') return '/dashboard'
  return '/'
}

// Después de cada deploy, los archivos de cada pantalla cambian de nombre:
// una pestaña abierta de antes pide uno que ya no existe y falla al
// navegar. Eso se arregla recargando (una sola vez cada 30 s, para no
// entrar en un bucle si el problema es otro).
const RELOAD_KEY = 'zaa-chunk-reload-at'
function isChunkLoadError(error) {
  const message = String(error?.message || '')
  return /dynamically imported module|Importing a module script failed|error loading dynamically|ChunkLoadError|Failed to fetch/i.test(message)
}

// Red de seguridad de último recurso: si un error de render se escapa (un
// campo inesperado en una respuesta del backend, por ejemplo), React
// desmonta todo el árbol y deja la pantalla en blanco/negra sin ningún
// mensaje. Esto lo intercepta y muestra algo accionable en vez de nada.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('Error no manejado en la UI:', error, info)
    if (isChunkLoadError(error)) {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
      if (Date.now() - last > 30000) {
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
        window.location.reload()
      }
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--bg)] px-6 text-center">
          <p className="text-lg font-semibold text-[var(--text-strong)]">Ocurrió un error inesperado.</p>
          <p className="max-w-sm text-sm text-[var(--muted)]">
            Algo falló al mostrar esta pantalla. Recargá la página; si el problema sigue,
            avisale al equipo de soporte.
          </p>
          <button
            type="button"
            onClick={() => window.location.assign(safeHomePath())}
            className="rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--bg)]"
          >
            Volver al inicio
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
