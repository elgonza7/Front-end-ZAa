import { apiFetch, mockDelay } from './client.js'
import { mockHandoffQueue } from '../lib/mockData.js'

const USE_MOCKS = false // flip to false once the /api/lab/handoff endpoints exist

let queueState = [...mockHandoffQueue]

// GET /api/lab/handoff -> dos tipos de ticket mezclados, distinguibles por
// "reason": "HumanRequested" (el paciente pidió hablar con un humano, el bot
// dejó de responderle hasta que un empleado tome la conversación) y
// "ResultsRequest" (el paciente pidió su resultado y ya dio nombre + DNI —
// el bot sigue respondiendo normal, esto solo avisa a quién hay que
// enviarle el resultado).
//
// Desde dic 2026 también vienen las ya tomadas (status "CLAIMED", visibles
// 24 h o hasta "Listo"). Por defecto se devuelven solo las pendientes, que es
// lo que cuentan el menú y el Panel; Atención humana pide todas.
export function isPendingHandoff(ticket) {
  return !ticket.status || ticket.status === 'PENDING'
}

export async function getHandoffQueue({ includeClaimed = false } = {}) {
  const queue = USE_MOCKS ? await mockDelay([...queueState]) : await apiFetch('/lab/handoff')
  return includeClaimed ? queue : queue.filter(isPendingHandoff)
}

// POST /api/lab/handoff/{conversationId}/claim -> un empleado toma la conversación
export async function claimConversation(conversationId) {
  if (USE_MOCKS) {
    queueState = queueState.filter((conv) => conv.id !== conversationId)
    return mockDelay({ id: conversationId, claimed: true })
  }
  return apiFetch(`/lab/handoff/${encodeURIComponent(conversationId)}/claim`, { method: 'POST' })
}

// POST /api/lab/handoff/{conversationId}/resolve -> "Listo": sale de la lista
export async function resolveConversation(conversationId) {
  if (USE_MOCKS) {
    queueState = queueState.filter((conv) => conv.id !== conversationId)
    return mockDelay(null)
  }
  return apiFetch(`/lab/handoff/${encodeURIComponent(conversationId)}/resolve`, { method: 'POST' })
}
