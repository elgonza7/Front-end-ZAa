// Los tokens de las obras sociales (OSDE, Swiss Medical, etc.) vencen a los
// pocos minutos. Desde que el paciente lo manda (tokenRecibidoAt, lo anota la
// IA) el equipo tiene esta ventana para autorizar la orden.
export const TOKEN_WINDOW_MS = 5 * 60 * 1000

export function hasReceivedToken(item) {
  return item.status === 'CLAIMED' && item.esperandoToken && Boolean(item.token) && Boolean(item.tokenRecibidoAt)
}

export function tokenRemainingMs(item, now) {
  if (!item.tokenRecibidoAt) return null
  return new Date(item.tokenRecibidoAt).getTime() + TOKEN_WINDOW_MS - now
}

// 263000 -> "4:23"
export function formatClock(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}
