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

// PATCH /api/lab/authorizations/{id} { status, fromStatus?, token?, esperandoToken? }
// fromStatus = el estado que la pantalla tenía a la vista: si otra persona ya
// la cambió, el backend responde 409 en vez de pisarlo.
// Al pasar de PENDING a CLAIMED ("Ya la cargué") el backend decide solo si la
// orden queda esperando token (según la obra social), salvo que se mande
// esperandoToken explícito.
export async function updateAuthorizationStatus(id, status, extra = {}) {
  return apiFetch(`/lab/authorizations/${id}`, { method: 'PATCH', body: JSON.stringify({ status, ...extra }) })
}

// GET /api/lab/authorizations/{id}/message -> { text, canSendFromPanel }
// Mensaje sugerido para avisarle al paciente (estado de la orden + las
// indicaciones previas de sus estudios). canSendFromPanel = false cuando
// pasaron más de 24 h desde el último mensaje del paciente (regla de WhatsApp).
export async function getAuthorizationMessage(id) {
  return apiFetch(`/lab/authorizations/${id}/message`)
}

// POST /api/lab/authorizations/{id}/notify { text }
export async function sendAuthorizationMessage(id, text) {
  return apiFetch(`/lab/authorizations/${id}/notify`, { method: 'POST', body: JSON.stringify({ text }) })
}
