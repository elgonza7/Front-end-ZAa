import { useCallback, useEffect, useRef, useState } from 'react'
import { Phone, IdCard, Stethoscope, Hash, FileText, ClipboardCheck, Send, Undo2, MessageCircle, CheckCircle2, Copy, Timer } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import MobileTokens from '../components/mobile/MobileTokens.jsx'
import { useIsMobile } from '../lib/useIsMobile.js'
import { notifyPendingChanged } from '../lib/pendingEvents.js'
import Card from '../components/ui/Card.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import NotifyModal from '../components/authorizations/NotifyModal.jsx'
import Field from '../components/authorizations/AuthField.jsx'
import { useToast } from '../lib/toastContext.js'
import { useVisiblePolling } from '../lib/useVisiblePolling.js'
import { timeAgo } from '../lib/timeAgo.js'
import { tokenRemainingMs, formatClock } from '../lib/tokenTimer.js'
import { getAuthorizations, updateAuthorizationStatus, AUTH_STATUS } from '../api/authorizationsService.js'

const POLL_MS = 15_000

export function TokensTutorial() {
  return (
    <>
      <p>
        Cuando un paciente manda el token, aparece un <strong>aviso arriba a la derecha</strong> en
        cualquier pantalla, con una <strong>cuenta regresiva de 5 minutos</strong> (los tokens vencen
        rápido). Tocalo y venís acá: el más urgente queda primero, con el botón Copiar.
      </p>
      <p>
        Acá aparecen las órdenes <strong>ya cargadas</strong> de obras sociales que <strong>piden token</strong>{' '}
        (se marca en Obras sociales → "Pide token"). Así el equipo sabe a quién le falta.
      </p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Pedir token:</strong> abre un mensaje listo para pedírselo al paciente.
        </li>
        <li>
          Si el paciente lo manda por el chat, <strong>el asistente lo anota solo</strong> y la tarjeta
          muestra "Token recibido". También podés escribirlo a mano.
        </li>
        <li>
          <strong>Autorizada:</strong> guarda el token, mueve la orden a Autorizaciones → Autorizadas y
          abre el aviso con las indicaciones previas para el paciente.
        </li>
      </ul>
    </>
  )
}

// Fuera del componente: el lint de pureza no distingue un handler del render.
function changeStamp() {
  return Date.now()
}

export default function LabTokens() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tokens, setTokens] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  async function copyToken(token) {
    try {
      await navigator.clipboard.writeText(token)
      toast.success('Token copiado')
    } catch {
      toast.error('No se pudo copiar. Seleccionalo a mano.')
    }
  }

  // Primero los que ya mandaron el token (el que vence antes, arriba).
  const sorted = [...items].sort((a, b) => {
    const ra = a.token ? tokenRemainingMs(a, now) : Infinity
    const rb = b.token ? tokenRemainingMs(b, now) : Infinity
    return ra - rb
  })
  const [notify, setNotify] = useState(null)
  const toast = useToast()
  const isMobile = useIsMobile()

  const lastChangeAt = useRef(0)

  const fetchItems = useCallback(() => {
    const startedAt = Date.now()
    getAuthorizations()
      .then((data) => {
        // Lectura que salió antes de un cambio hecho acá: datos viejos.
        if (startedAt < lastChangeAt.current) return
        setItems(data.filter((i) => i.status === AUTH_STATUS.loaded && i.esperandoToken))
        setError('')
      })
      .catch((err) => setError(err.message || 'Revisá tu conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(fetchItems, [fetchItems])
  useVisiblePolling(fetchItems, POLL_MS)

  function retry() {
    setLoading(true)
    setError('')
    fetchItems()
  }

  async function authorize(item) {
    const token = (tokens[item.id] ?? item.token ?? '').trim()
    setBusyId(item.id)
    try {
      const updated = await updateAuthorizationStatus(item.id, AUTH_STATUS.done, { fromStatus: item.status, ...(token ? { token } : {}) })
      lastChangeAt.current = changeStamp()
      setItems((prev) => prev.filter((i) => i.id !== item.id))
      toast.success('Autorizada')
      setNotify({ item: updated, title: `Indicaciones para ${updated.patientName}` })
      notifyPendingChanged()
      return true
    } catch (err) {
      toast.error(err.message || 'No se pudo actualizar. Intentá de nuevo.')
      if (err.status === 409) fetchItems()
      return false
    } finally {
      setBusyId(null)
    }
  }

  async function noToken(item) {
    setBusyId(item.id)
    try {
      await updateAuthorizationStatus(item.id, AUTH_STATUS.loaded, { fromStatus: item.status, esperandoToken: false })
      lastChangeAt.current = changeStamp()
      setItems((prev) => prev.filter((i) => i.id !== item.id))
      toast.success(isMobile ? 'Volvió a Órdenes → Cargadas' : 'Volvió a Autorizaciones → Cargadas')
      notifyPendingChanged()
      return true
    } catch (err) {
      toast.error(err.message || 'No se pudo actualizar. Intentá de nuevo.')
      if (err.status === 409) fetchItems()
      return false
    } finally {
      setBusyId(null)
    }
  }

  const notifyModal = notify && (
    <NotifyModal key={notify.item.id + notify.title} item={notify.item} title={notify.title} onClose={() => setNotify(null)} />
  )
  const help = (
    <HelpButton title="Cómo funciona Tokens">
      <TokensTutorial />
    </HelpButton>
  )

  if (isMobile) {
    return (
      <MobileTokens
        help={help}
        items={sorted}
        now={now}
        loading={loading}
        error={error}
        onRetry={retry}
        busyId={busyId}
        tokens={tokens}
        setToken={(id, value) => setTokens((prev) => ({ ...prev, [id]: value }))}
        onCopy={copyToken}
        onAsk={(item) => setNotify({ item, title: `Pedir token a ${item.patientName}` })}
        authorize={authorize}
        noToken={noToken}
      >
        {notifyModal}
      </MobileTokens>
    )
  }

  return (
    <LabLayout
      title="Tokens"
      subtitle="Órdenes cargadas que esperan el token del paciente"
      headerActions={help}
    >
      {loading ? (
        <PageLoader />
      ) : error !== '' && items.length === 0 ? (
        <ErrorState message={error} onRetry={retry} />
      ) : items.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-12 text-center">
          <CheckCircle2 size={32} className="text-emerald-400" />
          <p className="text-sm text-[var(--text-strong)]">No hay órdenes esperando token.</p>
          <p className="max-w-md text-xs text-[var(--muted)]">
            Cuando cargues una orden de una obra social que pide token, va a aparecer acá.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {sorted.map((item, index) => {
            const received = Boolean(item.token)
            const remaining = received ? tokenRemainingMs(item, now) : null
            const expired = remaining !== null && remaining <= 0
            const urgent = remaining !== null && !expired
            return (
              <Card
                key={item.id}
                className={`card-enter flex flex-col gap-3 p-5 ${urgent ? (remaining < 60_000 ? 'ring-2 ring-red-500/70' : 'ring-2 ring-amber-500/70') : ''}`}
              >
                {urgent && (
                  <p className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${remaining < 60_000 ? 'bg-red-500/15 text-red-400' : 'bg-amber-500/15 text-amber-400'}`}>
                    <Timer size={16} />
                    {index === 0 ? 'Urgente · ' : ''}quedan <span className="font-mono text-base">{formatClock(remaining)}</span> para autorizar
                  </p>
                )}
                {expired && (
                  <p className="flex items-center gap-2 rounded-xl bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-400">
                    <Timer size={16} /> El token ya venció: pedile uno nuevo.
                  </p>
                )}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-[var(--text-strong)]">{item.patientName}</p>
                    <a
                      href={`https://wa.me/${item.phone}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--accent)]"
                    >
                      <Phone size={12} /> {item.phone}
                      <MessageCircle size={12} />
                    </a>
                  </div>
                  <Badge variant={received ? 'success' : 'warning'}>{received ? 'Token recibido' : 'Falta token'}</Badge>
                </div>

                <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                  <Field icon={Stethoscope} label="Obra social" value={item.obraSocial} />
                  <Field icon={Hash} label="N° de afiliado" value={item.numeroAfiliado} />
                  <Field icon={IdCard} label="DNI" value={item.dni} />
                  <Field icon={FileText} label="Detalle" value={item.detalle} />
                </div>

                {received && (
                  <p className="success-pop rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-[var(--text-strong)]">
                    El paciente mandó el token: <strong className="font-mono text-base">{item.token}</strong>
                    {item.tokenRecibidoAt && <span className="text-xs text-[var(--muted)]"> · {timeAgo(item.tokenRecibidoAt)}</span>}
                    <button
                      type="button"
                      onClick={() => copyToken(item.token)}
                      className="press ml-2 inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 px-2 py-0.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/15"
                    >
                      <Copy size={12} /> Copiar
                    </button>
                  </p>
                )}

                <div>
                  <label htmlFor={`token-${item.id}`} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                    {received ? 'Corregir token' : 'Token (si te lo pasó por otro lado)'}
                  </label>
                  <input
                    id={`token-${item.id}`}
                    type="text"
                    maxLength={64}
                    value={tokens[item.id] ?? item.token ?? ''}
                    onChange={(event) => setTokens((prev) => ({ ...prev, [item.id]: event.target.value }))}
                    placeholder="Ej: 482193"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-sm text-[var(--text-strong)] outline-none placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)]"
                  />
                </div>

                <p className="text-xs text-[var(--muted)] [overflow-wrap:anywhere]">Último mensaje: "{item.lastMessage}" · {timeAgo(item.waitingSince)}</p>

                <div className="mt-auto flex flex-wrap gap-2">
                  {!received && (
                    <Button variant="outline" className="px-3 py-2 text-xs" onClick={() => setNotify({ item, title: `Pedir token a ${item.patientName}` })}>
                      <Send size={13} /> Pedir token
                    </Button>
                  )}
                  <Button className="px-3 py-2 text-xs" disabled={busyId === item.id} onClick={() => authorize(item)}>
                    <ClipboardCheck size={13} /> Autorizada
                  </Button>
                  <Button variant="outline" className="px-3 py-2 text-xs" disabled={busyId === item.id} onClick={() => noToken(item)}>
                    <Undo2 size={13} /> No necesita token
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      {notifyModal}
    </LabLayout>
  )
}
