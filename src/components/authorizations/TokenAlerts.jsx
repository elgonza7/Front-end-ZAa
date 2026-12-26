import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, KeyRound, X } from 'lucide-react'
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
// En el celular no flota (tapaba el encabezado y el menú): es una franja
// (variant="strip") o la primera tarjeta de Inicio (variant="card").
export default function TokenAlerts({ variant = 'floating' }) {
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

  const urgent = expired || remaining < 60_000
  const shortText = others > 0 ? `${pending.length} tokens recibidos` : `Token de ${first.patientName.split(' ')[0]}`

  if (variant === 'strip') {
    return (
      <div role="alert" className={`border-t ${urgent ? 'border-red-500/50 bg-red-600 text-white' : 'border-[var(--accent)]/50 bg-[var(--accent)] text-[var(--bg)]'}`}>
        <div className="mx-auto flex h-12 max-w-2xl items-center pl-[18px] pr-1">
          <button type="button" onClick={() => navigate('/dashboard/tokens')} className="flex h-12 min-w-0 flex-1 items-center gap-2.5 text-left text-[15px] font-semibold">
            <KeyRound size={19} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">{shortText}</span>
            <span className="shrink-0 tabular-nums">{expired ? 'Venció' : formatClock(remaining)}</span>
            <ChevronRight size={19} className="shrink-0" />
          </button>
          <button type="button" onClick={dismiss} aria-label="Cerrar aviso" className="flex h-12 w-11 shrink-0 items-center justify-center">
            <X size={19} />
          </button>
        </div>
      </div>
    )
  }

  if (variant === 'card') {
    return (
      <button
        type="button"
        role="alert"
        onClick={() => navigate('/dashboard/tokens')}
        className={`press mt-4 flex min-h-[72px] w-full items-center gap-3.5 rounded-2xl border bg-[var(--surface)] px-4 py-3 text-left ${urgent ? 'border-red-500' : 'border-[var(--accent)]'}`}
      >
        <KeyRound size={22} className={`shrink-0 ${urgent ? 'text-red-500' : 'text-[var(--accent)]'}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold text-[var(--text-strong)]">
            {others > 0 ? `Llegaron ${pending.length} tokens` : `Llegó el token de ${first.patientName.split(' ')[0]}`}
          </span>
          <span className="block text-sm text-[var(--muted)]">{expired ? 'Hay que pedir otro' : 'Tocá para autorizar'}</span>
        </span>
        <span className={`shrink-0 text-xl font-bold tabular-nums ${urgent ? 'text-red-500' : 'text-[var(--accent)]'}`}>
          {expired ? 'Venció' : formatClock(remaining)}
        </span>
      </button>
    )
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
