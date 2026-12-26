import { useEffect, useRef, useState } from 'react'
import { Headset, Phone, CheckCircle2, FileText, IdCard, Copy, MessageCircle, Check } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import { useToast } from '../lib/toastContext.js'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import { getHandoffQueue, claimConversation, resolveConversation, isPendingHandoff } from '../api/handoffService.js'
import { useVisiblePolling } from '../lib/useVisiblePolling.js'
import MobileHandoff from '../components/mobile/MobileHandoff.jsx'
import { useIsMobile } from '../lib/useIsMobile.js'
import { notifyPendingChanged } from '../lib/pendingEvents.js'

export function AtencionHumanaTutorial() {
  return (
    <>
      <p>
        Acá aparecen los pacientes que necesitan que <strong>alguien del equipo</strong> haga algo
        puntual — el asistente no puede (o no debe) resolverlo solo. Hay dos tipos de aviso, y se
        manejan distinto:
      </p>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-strong)]">
          <Headset size={14} className="text-[var(--accent)]" /> "Pidió hablar con alguien"
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          El paciente eligió esa opción en el flujo (o el asistente lo detectó solo). Si pidió algo
          concreto, el aviso lo dice (por ejemplo "Pidió: Retirar resultados"). El bot{' '}
          <strong>deja de responderle automáticamente</strong> desde ese momento. Contestale desde
          tu WhatsApp Business del celular (o tocá "Tomar conversación"): el bot se queda callado{' '}
          <strong>45 minutos desde el último mensaje que le mandes</strong> y después vuelve a
          responder solo. Si nadie lo toma, a las 24 horas el bot vuelve a atenderlo.
        </p>
      </div>
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-strong)]">
          <FileText size={14} className="text-[var(--accent)]" /> "Pidió su resultado"
        </p>
        <p className="mt-1 text-xs text-[var(--muted)]">
          El paciente pidió ver su resultado y ya dio nombre y DNI en la conversación. El bot{' '}
          <strong>sigue respondiendo normal</strong> — esto es solo un aviso para que alguien le
          envíe el portal, el PDF o el aviso manual (según cómo tengas configurada la entrega de
          resultados). El DNI aparece grande con un botón para copiarlo. Tocá "Tomar" para
          que tus compañeros sepan que ya lo está viendo alguien, y "Listo" cuando se lo mandes.
        </p>
      </div>
      <p className="text-xs text-[var(--muted)]">
        Las conversaciones tomadas <strong>no desaparecen</strong>: quedan abajo, marcadas como
        "Tomada", hasta que tocás "Listo" (o pasan 24 horas).
      </p>
      <p className="text-xs text-[var(--muted)]">
        Lo mismo pasa con cualquier paciente: si le escribís vos desde el celular, el bot no se
        mete en esa conversación por 45 minutos. Los pedidos para autorizar estudios con la obra
        social están en <strong>Autorizaciones</strong>.
      </p>
      <p className="text-xs text-[var(--muted)]">
        Si no tenés WhatsApp Business abierto en el celular (número dedicado, sin Coexistence),
        respondele al paciente desde otro medio a tu alcance — el teléfono que aparece en cada
        aviso es el suyo.
      </p>
    </>
  )
}

// La IA etiqueta el tema de cada pedido (ej: "retirar resultados"). Si es
// algo concreto se muestra eso; si es solo "quiero hablar con alguien",
// queda el texto genérico.
const GENERIC_TOPIC = /hablar|persona|humano|humana|atenci[oó]n|operador|asesor|saludo/i

// El backend serializa los enums en MAYÚSCULAS_CON_GUIONES ("RESULTS_REQUEST").
// Antes se comparaba con "ResultsRequest" y nunca coincidía: los pedidos de
// resultado se mostraban como "Pidió hablar con alguien".
function isResultsRequest(conv) {
  return conv.reason === 'RESULTS_REQUEST' || conv.reason === 'ResultsRequest'
}

function handoffLabel(conv) {
  const topic = (conv.topic || "").trim()
  if (topic && !GENERIC_TOPIC.test(topic)) {
    return "Pidió: " + topic.charAt(0).toUpperCase() + topic.slice(1)
  }
  return isResultsRequest(conv) ? "Pidió su resultado" : "Pidió hablar con alguien"
}

function timeAgo(isoString) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(isoString).getTime()) / 60000))
  if (minutes < 1) return 'recién'
  if (minutes < 60) return `hace ${minutes} min`
  return `hace ${Math.round(minutes / 60)} h`
}

export default function HandoffInbox() {
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')
  const toast = useToast()
  const isMobile = useIsMobile()

  const lastChangeAt = useRef(0)

  function fetchQueue() {
    const startedAt = Date.now()
    getHandoffQueue({ includeClaimed: true })
      .then((data) => {
        if (startedAt >= lastChangeAt.current) setQueue(data)
      })
      .catch((err) => setError(err.message || 'Revisá tu conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }

  useEffect(fetchQueue, [])

  // Refresco silencioso: si un compañero toma o termina una, se ve sin recargar.
  useVisiblePolling(() => {
    const startedAt = Date.now()
    getHandoffQueue({ includeClaimed: true })
      .then((data) => {
        if (startedAt >= lastChangeAt.current) setQueue(data)
      })
      .catch(() => {})
  }, 30000)

  function retryQueue() {
    setLoading(true)
    setError('')
    fetchQueue()
  }

  async function handleClaim(conv, openChat) {
    const id = conv.id
    // Se abre ANTES del await: si no, el navegador lo bloquea como popup.
    if (openChat) window.open(`https://wa.me/${conv.phone}`, '_blank', 'noopener,noreferrer')
    setBusyId(id)
    try {
      await claimConversation(id)
      lastChangeAt.current = Date.now()
      // Ya no desaparece: queda marcada como tomada (abajo de las pendientes).
      const claimedAt = new Date().toISOString()
      setQueue((prev) => prev.map((c) => (c.id === id ? { ...c, status: 'CLAIMED', claimedAt } : c)))
      notifyPendingChanged()
    } catch (err) {
      toast.error(err.message || 'No se pudo tomar la conversación. Intentá de nuevo.')
      fetchQueue()
    } finally {
      setBusyId(null)
    }
  }

  async function handleResolve(conv) {
    setBusyId(conv.id)
    try {
      await resolveConversation(conv.id)
      lastChangeAt.current = Date.now()
      setQueue((prev) => prev.filter((c) => c.id !== conv.id))
      toast.success('Listo, se sacó de Atención humana.')
      notifyPendingChanged()
      return true
    } catch (err) {
      toast.error(err.message || 'No se pudo marcar como lista. Intentá de nuevo.')
      return false
    } finally {
      setBusyId(null)
    }
  }

  async function copyDni(dni) {
    try {
      await navigator.clipboard.writeText(dni)
      toast.success('DNI copiado')
    } catch {
      toast.error('No se pudo copiar. Seleccionalo y copialo a mano.')
    }
  }

  const pending = queue.filter(isPendingHandoff)
  const claimed = queue.filter((c) => !isPendingHandoff(c))

  const help = (
    <HelpButton title="Cómo funciona Atención humana">
      <AtencionHumanaTutorial />
    </HelpButton>
  )

  if (isMobile) {
    return (
      <MobileHandoff
        help={help}
        pending={pending}
        claimed={claimed}
        labelOf={(conv) => handoffLabel(conv).replace('Pidió: ', '')}
        loading={loading}
        error={error}
        onRetry={retryQueue}
        busyId={busyId}
        onClaim={handleClaim}
        onResolve={handleResolve}
        onCopyDni={copyDni}
      />
    )
  }

  return (
    <LabLayout
      title="Atención humana"
      subtitle="Pacientes que necesitan que alguien del equipo haga algo — hablarles, o enviarles su resultado"
      headerActions={help}
    >
      {loading ? (
        <PageLoader />
      ) : error !== '' ? (
        <ErrorState message={error} onRetry={retryQueue} />
      ) : queue.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-12 text-center">
          <CheckCircle2 size={32} className="text-emerald-400" />
          <p className="text-sm text-[var(--text-strong)]">No hay nada pendiente de atención humana.</p>
          <p className="text-xs text-[var(--muted)]">
            Cuando un paciente pida hablar con una persona, o pida su resultado, aparecerá acá.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {pending.map((conv) => (
            <HandoffCard key={conv.id} conv={conv} busy={busyId === conv.id} onClaim={handleClaim} onResolve={handleResolve} onCopyDni={copyDni} />
          ))}
          {pending.length === 0 && (
            <p className="flex items-center gap-2 px-1 text-sm text-[var(--muted)]">
              <CheckCircle2 size={16} className="text-emerald-400" /> No hay nadie esperando.
            </p>
          )}
          {claimed.length > 0 && (
            <>
              <h2 className="px-1 pt-3 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                Tomadas ({claimed.length})
              </h2>
              {claimed.map((conv) => (
                <HandoffCard key={conv.id} conv={conv} busy={busyId === conv.id} onClaim={handleClaim} onResolve={handleResolve} onCopyDni={copyDni} />
              ))}
            </>
          )}
        </div>
      )}
    </LabLayout>
  )
}

function HandoffCard({ conv, busy, onClaim, onResolve, onCopyDni }) {
  const resultsRequest = isResultsRequest(conv)
  const claimed = !isPendingHandoff(conv)
  return (
    <Card className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between ${claimed ? 'opacity-80' : ''}`}>
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
          {resultsRequest ? <FileText size={18} /> : <Headset size={18} />}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[var(--text-strong)]">{conv.patientName}</p>
            <Badge variant={resultsRequest ? 'gold' : 'neutral'}>{handoffLabel(conv)}</Badge>
            {claimed && (
              <Badge variant="success">
                <Check size={12} /> Tomada {conv.claimedAt ? timeAgo(conv.claimedAt) : ''}
              </Badge>
            )}
          </div>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
            <Phone size={12} /> {conv.phone}
          </p>
          {conv.dni && (
            <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5">
              <IdCard size={16} className="text-[var(--accent)]" />
              <span className="text-xs text-[var(--muted)]">DNI</span>
              <span className="select-all font-mono text-base font-semibold tracking-wide text-[var(--text-strong)]">{conv.dni}</span>
              <button
                type="button"
                onClick={() => onCopyDni(conv.dni)}
                className="press ml-1 rounded-md p-1 text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text-strong)]"
                aria-label="Copiar DNI"
                title="Copiar DNI"
              >
                <Copy size={14} />
              </button>
            </div>
          )}
          <p className="mt-1.5 max-w-xl text-sm text-[var(--text)] [overflow-wrap:anywhere]">"{conv.lastMessage}"</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Pidió {timeAgo(conv.waitingSince)}</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        {claimed ? (
          <>
            <a
              href={`https://wa.me/${conv.phone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--text-strong)] hover:bg-[var(--surface)]"
            >
              <MessageCircle size={14} /> Abrir WhatsApp
            </a>
            <Button className="px-4 py-2 text-xs" disabled={busy} onClick={() => onResolve(conv)}>
              {busy ? 'Guardando…' : 'Listo'}
            </Button>
          </>
        ) : (
          <Button className="px-4 py-2 text-xs" disabled={busy} onClick={() => onClaim(conv, true)}>
            {busy ? 'Tomando…' : 'Tomar conversación'}
          </Button>
        )}
      </div>
    </Card>
  )
}
