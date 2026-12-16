import { useEffect, useState } from 'react'
import { Headset, Phone, CheckCircle2, FileText, IdCard } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import { useToast } from '../lib/toastContext.js'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import { getHandoffQueue, claimConversation } from '../api/handoffService.js'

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
          resultados). Tocá "Ya se lo envié" cuando lo hagas.
        </p>
      </div>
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
  const [claimingId, setClaimingId] = useState(null)
  const [error, setError] = useState('')
  const toast = useToast()

  function fetchQueue() {
    getHandoffQueue()
      .then(setQueue)
      .catch((err) => setError(err.message || 'Revisá tu conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }

  useEffect(fetchQueue, [])

  function retryQueue() {
    setLoading(true)
    setError('')
    fetchQueue()
  }

  async function handleClaim(conv, openChat) {
    const id = conv.id
    // Se abre ANTES del await: si no, el navegador lo bloquea como popup.
    if (openChat) window.open(`https://wa.me/${conv.phone}`, '_blank', 'noopener,noreferrer')
    setClaimingId(id)
    try {
      await claimConversation(id)
      setQueue((prev) => prev.filter((conv) => conv.id !== id))
    } catch (err) {
      toast.error(err.message || 'No se pudo tomar la conversación. Intentá de nuevo.')
    } finally {
      setClaimingId(null)
    }
  }

  return (
    <LabLayout
      title="Atención humana"
      subtitle="Pacientes que necesitan que alguien del equipo haga algo — hablarles, o enviarles su resultado"
      headerActions={
        <HelpButton title="Cómo funciona Atención humana">
          <AtencionHumanaTutorial />
        </HelpButton>
      }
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
          {queue.map((conv) => {
            const resultsRequest = isResultsRequest(conv)
            return (
              <Card key={conv.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                    {resultsRequest ? <FileText size={18} /> : <Headset size={18} />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[var(--text-strong)]">{conv.patientName}</p>
                      <Badge variant={resultsRequest ? 'gold' : 'neutral'}>
                        {handoffLabel(conv)}
                      </Badge>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                      <Phone size={12} /> {conv.phone}
                    </p>
                    {resultsRequest && conv.dni && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                        <IdCard size={12} /> DNI {conv.dni}
                      </p>
                    )}
                    <p className="mt-1.5 max-w-xl text-sm text-[var(--text)]">"{conv.lastMessage}"</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">Esperando {timeAgo(conv.waitingSince)}</p>
                  </div>
                </div>

                <Button
                  className="shrink-0 px-4 py-2 text-xs"
                  disabled={claimingId === conv.id}
                  onClick={() => handleClaim(conv, !resultsRequest)}
                >
                  {claimingId === conv.id ? 'Tomando…' : resultsRequest ? 'Ya se lo envié' : 'Tomar conversación'}
                </Button>
              </Card>
            )
          })}
        </div>
      )}
    </LabLayout>
  )
}
