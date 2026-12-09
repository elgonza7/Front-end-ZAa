import { useCallback, useEffect, useState } from 'react'
import {
  ClipboardCheck,
  Phone,
  IdCard,
  Stethoscope,
  Hash,
  FileText,
  Copy,
  CheckCircle2,
  Upload,
  Undo2,
  MessageCircle,
  Cake,
  Mail,
  Send,
} from 'lucide-react'
import Modal from '../components/ui/Modal.jsx'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import { useToast } from '../lib/toastContext.js'
import { useVisiblePolling } from '../lib/useVisiblePolling.js'
import {
  getAuthorizations,
  updateAuthorizationStatus,
  getAuthorizationMessage,
  sendAuthorizationMessage,
  AUTH_STATUS,
} from '../api/authorizationsService.js'

const POLL_MS = 45_000

const TABS = [
  { id: AUTH_STATUS.pending, label: 'Por cargar' },
  { id: AUTH_STATUS.loaded, label: 'Cargadas' },
  { id: AUTH_STATUS.done, label: 'Autorizadas' },
]

export function AutorizacionesTutorial() {
  return (
    <>
      <p>
        Cuando un paciente quiere hacerse un estudio con su obra social, el asistente le pide{' '}
        la <strong>foto de la orden</strong>, nombre y apellido, DNI, fecha de nacimiento, mail,
        teléfono y <strong>todos los datos que pide esa cobertura</strong> (número de afiliado, token,
        etc. — lo que tengas cargado en Obras sociales). Cuando los tiene, el pedido aparece acá.
      </p>
      <p>
        Las fotos (orden médica, credencial) <strong>no se ven acá</strong>: las tenés en el chat de ese
        paciente en tu WhatsApp Business. Tocá el número para abrir la conversación.
      </p>
      <p>Cada pedido pasa por tres pasos:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <strong>Por cargar:</strong> recién llegó. Cargala en el sistema de la obra social y tocá
          "Ya la cargué".
        </li>
        <li>
          <strong>Cargadas:</strong> estás esperando la respuesta de la obra social. Cuando la
          autoricen, tocá "Autorizada".
        </li>
        <li>
          <strong>Autorizadas:</strong> quedan visibles 7 días por si necesitás revisarlas.
        </li>
      </ul>
      <p>
        El asistente <strong>sigue respondiendo</strong> al paciente mientras tanto. Al marcarla como
        autorizada se abre <strong>"Avisar al paciente"</strong>: un mensaje listo (que podés editar) con
        la autorización y las <strong>indicaciones previas</strong> de sus estudios, sacadas de
        Indicaciones analíticas.
      </p>
      <p>
        WhatsApp solo deja mandarlo desde el sistema si el paciente escribió en las últimas 24 horas. Si
        pasó más tiempo, el botón lo abre en tu WhatsApp con el texto ya escrito.
      </p>
    </>
  )
}

function timeAgo(isoString) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(isoString).getTime()) / 60000))
  if (minutes < 1) return 'recién'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.round(hours / 24)
  return days === 1 ? 'hace 1 día' : `hace ${days} días`
}

function copyText(item) {
  return [
    `Paciente: ${item.patientName}`,
    item.dni && `DNI: ${item.dni}`,
    item.obraSocial && `Obra social: ${item.obraSocial}`,
    item.numeroAfiliado && `N° de afiliado: ${item.numeroAfiliado}`,
    item.fechaNacimiento && `Fecha de nacimiento: ${item.fechaNacimiento}`,
    item.email && `Mail: ${item.email}`,
    item.telefonoContacto && `Teléfono de contacto: ${item.telefonoContacto}`,
    item.detalle && `Detalle: ${item.detalle}`,
    `Teléfono: ${item.phone}`,
  ]
    .filter(Boolean)
    .join('\n')
}

function Field({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <p className="flex items-start gap-1.5 text-sm text-[var(--text)]">
      <Icon size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
      <span>
        <span className="text-[var(--muted)]">{label}:</span>{' '}
        <span className="font-medium text-[var(--text-strong)]">{value}</span>
      </span>
    </p>
  )
}

function NotifyModal({ item, onClose }) {
  const [text, setText] = useState('')
  const [canSend, setCanSend] = useState(false)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    getAuthorizationMessage(item.id)
      .then((data) => {
        if (cancelled) return
        setText(data.text)
        setCanSend(data.canSendFromPanel)
      })
      .catch((err) => !cancelled && toast.error(err.message || 'No se pudo armar el mensaje.'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [item.id, toast])

  async function handleSend() {
    setSending(true)
    try {
      await sendAuthorizationMessage(item.id, text)
      toast.success('Mensaje enviado al paciente')
      onClose()
    } catch (err) {
      toast.error(err.message || 'No se pudo enviar. Probá abrirlo en WhatsApp.')
    } finally {
      setSending(false)
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Mensaje copiado')
    } catch {
      toast.error('No se pudo copiar. Seleccioná el texto a mano.')
    }
  }

  const waLink = `https://wa.me/${item.phone}?text=${encodeURIComponent(text)}`

  return (
    <Modal open onClose={onClose} title={`Avisar a ${item.patientName}`} size="lg">
      {loading ? (
        <PageLoader />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-[var(--muted)]">
            Revisalo y editalo si hace falta. Las indicaciones salen de <strong>Indicaciones analíticas</strong>{' '}
            según los estudios del pedido.
          </p>
          <label htmlFor="auth-notify-text" className="sr-only">
            Mensaje para el paciente
          </label>
          <textarea
            id="auth-notify-text"
            rows={12}
            maxLength={4000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
          {!canSend && (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-[var(--text)]">
              El paciente no escribió en las últimas 24 horas: WhatsApp no deja mandarlo desde el sistema.
              Abrilo en tu WhatsApp — el texto ya va escrito.
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" className="px-3 py-2 text-xs" onClick={handleCopy}>
              <Copy size={13} /> Copiar
            </Button>
            {canSend ? (
              <Button className="px-3 py-2 text-xs" disabled={sending || text.trim() === ''} onClick={handleSend}>
                <Send size={13} /> {sending ? 'Enviando…' : 'Enviar por WhatsApp'}
              </Button>
            ) : (
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                onClick={onClose}
                className="press inline-flex items-center gap-1.5 rounded-xl border border-[var(--text-strong)]/10 bg-gradient-to-r from-[var(--accent)] to-[#FCEABB] px-3 py-2 text-xs font-semibold text-black hover:brightness-105"
              >
                <MessageCircle size={13} /> Abrir en WhatsApp
              </a>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function LabAuthorizations() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState(AUTH_STATUS.pending)
  const [busyId, setBusyId] = useState(null)
  const [notifyItem, setNotifyItem] = useState(null)
  const toast = useToast()

  const fetchItems = useCallback(() => {
    getAuthorizations()
      .then((data) => {
        setItems(data)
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

  async function changeStatus(item, status, message) {
    setBusyId(item.id)
    try {
      const updated = await updateAuthorizationStatus(item.id, status)
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
      toast.success(message)
      if (status === AUTH_STATUS.done) setNotifyItem(updated)
    } catch (err) {
      toast.error(err.message || 'No se pudo actualizar. Intentá de nuevo.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleCopy(item) {
    try {
      await navigator.clipboard.writeText(copyText(item))
      toast.success('Datos copiados')
    } catch {
      toast.error('No se pudo copiar. Seleccioná el texto a mano.')
    }
  }

  const counts = Object.fromEntries(TABS.map((t) => [t.id, items.filter((i) => i.status === t.id).length]))
  const visible = items.filter((i) => i.status === tab)

  return (
    <LabLayout
      title="Autorizaciones"
      subtitle="Órdenes que el asistente dejó listas para cargar y autorizar con la obra social"
      headerActions={
        <HelpButton title="Cómo funcionan las autorizaciones">
          <AutorizacionesTutorial />
        </HelpButton>
      }
    >
      {loading ? (
        <PageLoader />
      ) : error !== '' && items.length === 0 ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {TABS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setTab(option.id)}
                aria-pressed={tab === option.id}
                className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  tab === option.id
                    ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--muted)] hover:text-[var(--text-strong)]'
                }`}
              >
                {option.label}
                <span className="rounded-full bg-[var(--bg)] px-1.5 text-xs">{counts[option.id]}</span>
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 p-12 text-center">
              <CheckCircle2 size={32} className="text-emerald-400" />
              <p className="text-sm text-[var(--text-strong)]">
                {tab === AUTH_STATUS.pending
                  ? 'No hay órdenes por cargar.'
                  : tab === AUTH_STATUS.loaded
                    ? 'No hay órdenes esperando a la obra social.'
                    : 'No hay órdenes autorizadas en los últimos 7 días.'}
              </p>
              {tab === AUTH_STATUS.pending && (
                <p className="max-w-md text-xs text-[var(--muted)]">
                  Cuando un paciente le pase al asistente los datos para autorizar un estudio, va a
                  aparecer acá con todo listo para cargar.
                </p>
              )}
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {visible.map((item) => (
                <Card key={item.id} className="flex flex-col gap-3 p-5">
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
                    <Badge variant={item.status === AUTH_STATUS.done ? 'success' : item.status === AUTH_STATUS.loaded ? 'gold' : 'warning'}>
                      {item.status === AUTH_STATUS.done ? 'Autorizada' : item.status === AUTH_STATUS.loaded ? 'Cargada' : 'Por cargar'}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                    <Field icon={Stethoscope} label="Obra social" value={item.obraSocial} />
                    <Field icon={Hash} label="N° de afiliado" value={item.numeroAfiliado} />
                    <Field icon={IdCard} label="DNI" value={item.dni} />
                    <Field icon={Cake} label="Nacimiento" value={item.fechaNacimiento} />
                    <Field icon={Mail} label="Mail" value={item.email} />
                    <Field icon={Phone} label="Teléfono de contacto" value={item.telefonoContacto} />
                    <Field icon={FileText} label="Detalle" value={item.detalle} />
                  </div>

                  <p className="text-xs text-[var(--muted)]">
                    Último mensaje: "{item.lastMessage}" · {timeAgo(item.waitingSince)}
                  </p>

                  <div className="mt-auto flex flex-wrap gap-2">
                    <Button variant="outline" className="px-3 py-2 text-xs" onClick={() => handleCopy(item)}>
                      <Copy size={13} /> Copiar datos
                    </Button>
                    {item.status !== AUTH_STATUS.pending && (
                      <Button variant="outline" className="px-3 py-2 text-xs" onClick={() => setNotifyItem(item)}>
                        <Send size={13} /> Avisar al paciente
                      </Button>
                    )}
                    {item.status === AUTH_STATUS.pending && (
                      <Button
                        className="px-3 py-2 text-xs"
                        disabled={busyId === item.id}
                        onClick={() => changeStatus(item, AUTH_STATUS.loaded, 'Marcada como cargada')}
                      >
                        <Upload size={13} /> Ya la cargué
                      </Button>
                    )}
                    {item.status === AUTH_STATUS.loaded && (
                      <>
                        <Button
                          className="px-3 py-2 text-xs"
                          disabled={busyId === item.id}
                          onClick={() => changeStatus(item, AUTH_STATUS.done, 'Marcada como autorizada')}
                        >
                          <ClipboardCheck size={13} /> Autorizada
                        </Button>
                        <Button
                          variant="outline"
                          className="px-3 py-2 text-xs"
                          disabled={busyId === item.id}
                          onClick={() => changeStatus(item, AUTH_STATUS.pending, 'Volvió a "Por cargar"')}
                        >
                          <Undo2 size={13} /> Volver a por cargar
                        </Button>
                      </>
                    )}
                    {item.status === AUTH_STATUS.done && (
                      <Button
                        variant="outline"
                        className="px-3 py-2 text-xs"
                        disabled={busyId === item.id}
                        onClick={() => changeStatus(item, AUTH_STATUS.loaded, 'Volvió a "Cargadas"')}
                      >
                        <Undo2 size={13} /> Reabrir
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
      {notifyItem && <NotifyModal key={notifyItem.id} item={notifyItem} onClose={() => setNotifyItem(null)} />}
    </LabLayout>
  )
}
