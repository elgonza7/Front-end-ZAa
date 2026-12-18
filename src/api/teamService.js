import { apiFetch } from './client.js'

// Pantalla Equipo (solo Admin): ver /api/lab/team en el backend (TeamService).
export function getTeam() {
  return apiFetch('/lab/team')
}

// { nombre, rol } -> { id, link, expiresAt }. El link se muestra UNA vez.
export function createInvitation(nombre, rol) {
  return apiFetch('/lab/team/invitations', { method: 'POST', body: JSON.stringify({ nombre, rol }) })
}

// Genera un link nuevo (el anterior deja de andar).
export function renewInvitationLink(id) {
  return apiFetch(`/lab/team/invitations/${encodeURIComponent(id)}/link`, { method: 'POST' })
}

export function revokeInvitation(id) {
  return apiFetch(`/lab/team/invitations/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function updateMemberRole(usuarioId, rol) {
  return apiFetch(`/lab/team/members/${encodeURIComponent(usuarioId)}`, { method: 'PATCH', body: JSON.stringify({ rol }) })
}

export function removeMember(usuarioId) {
  return apiFetch(`/lab/team/members/${encodeURIComponent(usuarioId)}`, { method: 'DELETE' })
}

// Públicos (sin sesión): la persona invitada abre /unirme?token=...
export function getTeamInvitation(token) {
  return apiFetch(`/public/team-invitations/${encodeURIComponent(token)}`)
}

export function acceptTeamInvitation(token, email, password) {
  return apiFetch(`/public/team-invitations/${encodeURIComponent(token)}/accept`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}
