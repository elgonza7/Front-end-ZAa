import { useEffect, useState } from 'react'
import { Copy, MessageCircle, Send } from 'lucide-react'
import Modal from '../ui/Modal.jsx'
import Button from '../ui/Button.jsx'
import PageLoader from '../ui/PageLoader.jsx'
import { useToast } from '../../lib/toastContext.js'
import { getAuthorizationMessage, sendAuthorizationMessage } from '../../api/authorizationsService.js'

// "Avisar al paciente": el backend arma el texto según el estado del pedido
// (pedir el token, o "cargada/autorizada" + indicaciones previas). Se manda
// por la API si el paciente escribió en las últimas 24 h; si no, wa.me.
export default function NotifyModal({ item, onClose, title }) {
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
    <Modal open onClose={onClose} title={title ?? `Avisar a ${item.patientName}`} size="lg">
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
