import { apiFetch } from './client.js'

// El backend manda los enums en MAYÚSCULAS_CON_GUIONES (ver
// UpperSnakeCaseNamingPolicy): PENDING = por cargar, CLAIMED = cargada
// (esperando a la obra social), RESOLVED = autorizada.
export const AUTH_STATUS = {
  pending: 'PENDING',
  loaded: 'CLAIMED',
  done: 'RESOLVED',
}

// GET /api/lab/authorizations -> pedidos de autorización que juntó el asistente
export async function getAuthorizations() {
  return apiFetch('/lab/authorizations')
}

// PATCH /api/lab/authorizations/{id} { status }
export async function updateAuthorizationStatus(id, status) {
  return apiFetch(`/lab/authorizations/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
}
