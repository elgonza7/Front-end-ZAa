import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { KeyRound, X } from 'lucide-react'
import { getAuthorizations } from '../../api/authorizationsService.js'
import { useVisiblePolling } from '../../lib/useVisiblePolling.js'
import { hasReceivedToken, tokenRemainingMs, formatClock } from '../../lib/tokenTimer.js'

// Tokens vencen rápido: se consulta seguido (solo con la pestaña visible).
const POLL_MS = 15_000
// Después de vencido, el aviso sigue un rato (para que se pida otro) y se va.
const SHOW_EXPIRED_MS = 10 * 60 * 1000
const DISMISSED_KEY = 'zero_token_alerts_dismissed'

function readDismissed() {
  try {
    return JSON.parse(sessionStorage.getItem(DISMISSED_KEY) || '[]')
  } catch {
    return []
  }
}

const alertKey = (item) => `${item.id}:${item.tokenRecibidoAt}`

// Aviso flotante (arriba a la derecha, en cualquier pantalla del panel):
// "Fulano te envió el token, quedan 4:12 para autorizar". Tocarlo lleva a Tokens.
export default function TokenAlerts() {
  const [items, setItems] = useState([])
  const [now, setNow] = useState(() => Date.now())
  const [dismissed, setDismissed] = useState(readDismissed)
  const navigate = useNavigate()
  const location = useLocation()

  const fetchItems = useCallback(() => {
    getAuthorizations()
      .then((data) => {
        setItems(data.filter(hasReceivedToken))
        setNow(Date.now())
      })
      .catch(() => {})
  }, [])

  useEffect(fetchItems, [fetchItems])
  useVisiblePolling(fetchItems, POLL_MS)

  const pending = items
    .filter((item) => !dismissed.includes(alertKey(item)))
    .map((item) => ({ item, remaining: tokenRemainingMs(item, now) }))
    .filter(({ remaining }) => remaining > -SHOW_EXPIRED_MS)
    .sort((a, b) => a.remaining - b.remaining)

  useEffect(() => {
    if (pending.length === 0) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [pending.length])

  if (pending.length === 0 || location.pathname === '/dashboard/tokens') return null

  const { item: first, remaining } = pending[0]
  const expired = remaining <= 0
  const others = pending.length - 1

  function dismiss(event) {
    event.stopPropagation()
    const next = [...dismissed, ...pending.map(({ item }) => alertKey(item))]
    setDismissed(next)
    sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(next))
  }

  return (
    <div className="toast-in fixed right-4 top-4 z-50 w-[min(92vw,380px)]" role="alert">
      <button
        type="button"
        onClick={() => navigate('/dashboard/tokens')}
        className={`press flex w-full items-start gap-3 rounded-2xl border p-4 text-left shadow-xl ${
          expired
            ? 'border-red-500/50 bg-[var(--surface)]'
            : remaining < 60_000
              ? 'border-red-500/60 bg-[var(--surface)]'
              : 'border-amber-500/60 bg-[var(--surface)]'
        }`}
      >
        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${expired || remaining < 60_000 ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400'}`}>
          <KeyRound size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-[var(--text-strong)]">
            {others > 0 ? `${pending.length} pacientes te enviaron el token` : `${first.patientName} te envió el token`}
          </span>
          <span className="mt-0.5 block text-sm text-[var(--text)]">
            {expired ? (
              <>El token de {first.patientName} <strong className="text-red-400">ya venció</strong>: pedile uno nuevo.</>
            ) : (
              <>
                Quedan <strong className={`font-mono ${remaining < 60_000 ? 'text-red-400' : 'text-amber-400'}`}>{formatClock(remaining)}</strong>{' '}
                para autorizar{others > 0 ? ` la de ${first.patientName}` : ''}.
              </>
            )}
          </span>
          <span className="mt-1 block text-xs text-[var(--muted)]">Tocá para ir a Tokens</span>
        </span>
        <span
          role="button"
          tabIndex={0}
          aria-label="Cerrar aviso"
          onClick={dismiss}
          onKeyDown={(event) => (event.key === 'Enter' || event.key === ' ') && dismiss(event)}
          className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--text-strong)]"
        >
          <X size={16} />
        </span>
      </button>
    </div>
  )
}
