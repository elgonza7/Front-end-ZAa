// Base HTTP client for the ZeroAutoapp backend (ASP.NET Core Minimal APIs).
// Set VITE_API_BASE_URL in a .env file to point this at the real API
// (e.g. VITE_API_BASE_URL=https://api.zeroautoapp.com). Defaults to a same-origin
// "/api" prefix so it works behind a reverse proxy in production.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const TOKEN_KEY = 'zero_token'
const ROLE_KEY = 'zero_role'
const LAB_ID_KEY = 'zero_lab_id'
const MUST_CHANGE_PASSWORD_KEY = 'zero_must_change_password'
const ONBOARDING_COMPLETED_KEY = 'zero_onboarding_completed'
const LAB_ROLE_KEY = 'zero_lab_role'

// "Mantener sesión iniciada": copia de la sesión en localStorage (sobrevive
// a cerrar el navegador). La sesión activa de cada pestaña sigue viviendo en
// sessionStorage (ver initCrossTabAuthSync): esta copia solo se usa para
// arrancar una pestaña nueva ya logueada, así no se vuelve al bug de
// pestañas que se pisan entre laboratorios distintos.
const SAVED_SESSION_KEY = 'zero_saved_session'

function readSavedSession() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_SESSION_KEY) || 'null')
  } catch {
    return null
  }
}

function patchSavedSession(patch) {
  const saved = readSavedSession()
  if (saved) localStorage.setItem(SAVED_SESSION_KEY, JSON.stringify({ ...saved, ...patch }))
}

function tokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return !payload.exp || payload.exp * 1000 <= Date.now()
  } catch {
    return true
  }
}

// Se llama al arrancar la app: si esta pestaña no tiene sesión pero hay una
// guardada y vigente, se usa esa.
export function restoreSavedSession() {
  if (sessionStorage.getItem(TOKEN_KEY)) return
  const saved = readSavedSession()
  if (!saved?.token) return
  if (tokenExpired(saved.token)) {
    localStorage.removeItem(SAVED_SESSION_KEY)
    return
  }
  setAuthSession(saved)
}

export function getAuthToken() {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token)
  else sessionStorage.removeItem(TOKEN_KEY)
}

export function getAuthRole() {
  return sessionStorage.getItem(ROLE_KEY)
}

export function getAuthLabId() {
  return sessionStorage.getItem(LAB_ID_KEY)
}

export function getMustChangePassword() {
  return sessionStorage.getItem(MUST_CHANGE_PASSWORD_KEY) === 'true'
}

export function setMustChangePassword(value) {
  if (value) sessionStorage.setItem(MUST_CHANGE_PASSWORD_KEY, 'true')
  else sessionStorage.removeItem(MUST_CHANGE_PASSWORD_KEY)
  patchSavedSession({ mustChangePassword: !!value })
}

// true por default: para roles/casos sin un laboratorio todavía resuelto
// (admin, o el selector de cuenta con varios laboratorios) no tiene sentido
// forzar el asistente de configuración inicial.
// Rol en el equipo del laboratorio (ADMIN / PROFESIONAL / RECEPCION, ver
// lib/labRoles.js). Viene en el login y se refresca con GET /lab/me.
export function getLabRole() {
  return sessionStorage.getItem(LAB_ROLE_KEY)
}

export function setLabRole(labRole) {
  if (labRole) sessionStorage.setItem(LAB_ROLE_KEY, labRole)
  else sessionStorage.removeItem(LAB_ROLE_KEY)
  patchSavedSession({ labRole: labRole || null })
}

export function getOnboardingCompleted() {
  return sessionStorage.getItem(ONBOARDING_COMPLETED_KEY) !== 'false'
}

export function setOnboardingCompleted(value) {
  if (value) sessionStorage.removeItem(ONBOARDING_COMPLETED_KEY)
  else sessionStorage.setItem(ONBOARDING_COMPLETED_KEY, 'false')
  patchSavedSession({ onboardingCompleted: !!value })
}

// Guarda la sesión completa que devuelve POST /api/auth/login
// ({ token, role, labId, mustChangePassword, onboardingCompleted }) — se
// llama una sola vez, desde authService.login().
export function setAuthSession({ token, role, labId, mustChangePassword, onboardingCompleted, labRole }, { remember } = {}) {
  if (remember === true && token) {
    localStorage.setItem(
      SAVED_SESSION_KEY,
      JSON.stringify({ token, role, labId, mustChangePassword, onboardingCompleted: onboardingCompleted ?? true, labRole: labRole || null }),
    )
  } else if (remember === false || !token) {
    localStorage.removeItem(SAVED_SESSION_KEY)
  }
  setAuthToken(token)
  if (role) sessionStorage.setItem(ROLE_KEY, role)
  else sessionStorage.removeItem(ROLE_KEY)
  if (labId) sessionStorage.setItem(LAB_ID_KEY, labId)
  else sessionStorage.removeItem(LAB_ID_KEY)
  if (labRole) sessionStorage.setItem(LAB_ROLE_KEY, labRole)
  else sessionStorage.removeItem(LAB_ROLE_KEY)
  setMustChangePassword(mustChangePassword)
  setOnboardingCompleted(onboardingCompleted ?? true)
}

export function clearAuthSession() {
  setAuthSession({ token: null, role: null, labId: null, mustChangePassword: false, onboardingCompleted: true, labRole: null })
}

// Si el token queda inválido o vencido (401), no tiene sentido mostrarle al
// usuario un error rojo en rojo y obligarlo a cerrar sesión a mano — se
// limpia la sesión y se manda a /login directo. El reload completo (no
// navigate de React Router) es a propósito: reinicia todo el estado de la
// app en vez de dejar pantallas a medio cargar con datos viejos.
function handleUnauthorized() {
  clearAuthSession()
  if (window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

// La sesión vive en sessionStorage (no localStorage) a propósito: así cada
// pestaña tiene su propia cuenta logueada de forma completamente
// independiente — podés tener el laboratorio A en una pestaña y el B en
// otra sin que se pisen. (Antes usaba localStorage, que SÍ se comparte entre
// pestañas del mismo navegador: iniciar sesión en la pestaña B con otra
// cuenta pisaba el token de la pestaña A, y ambas terminaban mostrando la
// última cuenta logueada — el bug de "veo los datos de otro laboratorio".)
//
// sessionStorage sí se comparte entre una pestaña y sus duplicados (Ctrl+clic
// en "Duplicar pestaña"), así que este listener sigue siendo útil para ese
// caso puntual: si cerrás sesión en el original, el duplicado se entera.
export function initCrossTabAuthSync() {
  window.addEventListener('storage', (event) => {
    if (event.key === TOKEN_KEY && event.newValue !== event.oldValue) {
      window.location.reload()
    }
  })
}

const NETWORK_ERROR_MESSAGE =
  'No se pudo conectar con el servidor. Revisá tu conexión a internet e intentá de nuevo en unos segundos.'

// Thin fetch wrapper: JSON in/out, bearer token auto-attached, JWT ready for
// the [Authorize] endpoints described in the architecture doc.
export async function apiFetch(path, options = {}) {
  const token = getAuthToken()

  // Si el body es FormData (subida de archivos), el navegador tiene que
  // poner su propio Content-Type con el boundary del multipart — si
  // forzamos "application/json" acá, el backend recibe application/json
  // con un body que no lo es y responde 415. Pasar headers:{} desde el
  // caller no alcanza para evitar esto porque igual heredaba el default.
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData

  const request = () => fetch(`${API_BASE_URL}${path}`, {
    ...options,
    // Nunca reusar una respuesta cacheada por el navegador: la URL de un GET
    // (ej. /lab/me) es la misma para cualquier cuenta, y el caché HTTP no
    // distingue por el header Authorization — sin esto, cambiar de cuenta en
    // la misma pestaña podía mostrar datos de la sesión anterior hasta que
    // algo forzara un refetch real.
    cache: 'no-store',
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  // Sin red, o el servidor reiniciando (deploy en Render): fetch tira un
  // TypeError en inglés ("Failed to fetch"). Las lecturas se reintentan una
  // vez a los 2 s; las escrituras no (podrían guardarse dos veces).
  const method = (options.method || 'GET').toUpperCase()
  let response
  try {
    response = await request()
  } catch {
    if (method === 'GET') {
      await new Promise((resolve) => setTimeout(resolve, 2000))
      try {
        response = await request()
      } catch {
        throw new Error(NETWORK_ERROR_MESSAGE)
      }
    } else {
      throw new Error(NETWORK_ERROR_MESSAGE)
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized()
    }
    // .status para que una pantalla distinga, por ejemplo, un 409 ("otra
    // persona ya lo cambió") de un error cualquiera.
    throw Object.assign(new Error(await extractErrorMessage(response, path)), { status: response.status })
  }

  if (response.status === 204) return null
  return response.json()
}

// El backend devuelve errores como ProblemDetails (application/problem+json,
// { title, status, detail }) o, para errores de validación de FluentValidation,
// como { errors: { campo: ["mensaje"] } }. Nunca mostramos el JSON crudo en la UI.
async function extractErrorMessage(response, path) {
  const raw = await response.text().catch(() => '')

  if (raw) {
    try {
      const body = JSON.parse(raw)
      if (body.detail) return body.detail
      if (body.errors && typeof body.errors === 'object') {
        const firstField = Object.values(body.errors)[0]
        if (Array.isArray(firstField) && firstField.length > 0) return firstField[0]
      }
      if (body.title) return body.title
    } catch {
      // No era JSON: seguimos con el texto crudo como último recurso.
    }
  }

  // Render/proxy caído (502/503/504): suele venir una página HTML, no un
  // mensaje para mostrar.
  if (response.status === 429 && !raw) {
    return 'Demasiados intentos seguidos. Esperá un minuto e intentá de nuevo.'
  }
  if (response.status >= 502 && response.status <= 504) {
    return 'El servidor se está reiniciando. Esperá unos segundos e intentá de nuevo.'
  }
  if (raw && raw.trimStart().startsWith('<')) {
    return `Ocurrió un error (${response.status}). Intentá de nuevo en unos segundos.`
  }
  return raw || response.statusText || `Error ${response.status} en ${path}`
}

// Small helper used by the mock services below to simulate network latency
// without blocking the UI thread logic. Safe to delete once real endpoints
// are wired up.
export function mockDelay(value, ms = 350) {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}
