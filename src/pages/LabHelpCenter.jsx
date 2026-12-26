import { useState } from 'react'
import { Mail, Send, CheckCircle2, ChevronDown, GraduationCap } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import { useIsMobile } from '../lib/useIsMobile.js'
import Card from '../components/ui/Card.jsx'
import { useToast } from '../lib/toastContext.js'
import Button from '../components/ui/Button.jsx'
import { submitFeedback } from '../api/feedbackService.js'

const SUPPORT_EMAIL = 'zeroautoapp@gmail.com'

// Explicado en lenguaje simple a propósito: quien usa esto es un bioquímico o
// el dueño del laboratorio, no alguien de sistemas. Nada de jerga técnica.
const TUTORIAL_ITEMS = [
  {
    question: '¿Qué es un "token"?',
    answer:
      'Es la unidad con la que se mide cuánto "piensa y escribe" la inteligencia artificial. ' +
      'No es plata ni minutos, y tampoco es lo mismo que una charla: es más parecido a contar ' +
      'palabras. Cada vez que un paciente te escribe y el asistente responde, se gastan algunos ' +
      'tokens — una conversación corta gasta pocos miles, una larga con muchas idas y vueltas ' +
      'gasta más. Por eso el cupo de tu plan (por ejemplo, 2.200.000 tokens) no quiere decir "2,2 ' +
      'millones de charlas": una charla típica gasta entre 4.000 y 6.000 tokens, así que ese cupo ' +
      'alcanza para varios cientos de conversaciones por mes.',
  },
  {
    question: '¿Qué pasa si me quedo sin tokens en el mes?',
    answer:
      'El asistente se pone en pausa hasta el 1° del mes siguiente: los mensajes de tus pacientes ' +
      'siguen llegando a tu WhatsApp y los responde tu equipo a mano, como antes. Nunca se cobra ' +
      'nada extra, así que no se puede generar una deuda. Desde el 80% te avisamos en el panel, y ' +
      'si cambiás a un plan más grande en Facturación, el asistente vuelve a responder al instante.',
  },
  {
    question: '¿Cómo hace el asistente para responder a mis pacientes?',
    answer:
      'Conectás tu número de WhatsApp Business a la plataforma (una sola vez, desde "Conectar ' +
      'WhatsApp"). A partir de ahí, cuando un paciente te escribe, la inteligencia artificial lee ' +
      'el mensaje y responde automáticamente usando la información que vos cargaste: tu mensaje ' +
      'de bienvenida, el árbol de conversación y los PDF de tu base de conocimiento.',
  },
  {
    question: '¿Qué es el "árbol de conversación" (Flujo)?',
    answer:
      'Es como un mapa de las preguntas y respuestas más comunes de tu laboratorio, organizado en ' +
      'ramas: por ejemplo "Indicaciones para un análisis de sangre" puede abrirse en "Ayuno", ' +
      '"Horarios" y "Dirección". El asistente lo usa como guía para saber qué contestar. Ya viene ' +
      'con contenido cargado para que edites solo lo que sea distinto en tu laboratorio (tus ' +
      'horarios, tu dirección, tus datos de pago) en vez de escribir todo de cero.',
  },
  {
    question: '¿Qué es la "Base de conocimiento"?',
    answer:
      'Es donde subís tus PDF: cartillas de obras sociales, horarios de sucursales, instrucciones ' +
      'de estudios puntuales. El sistema lee ese PDF una sola vez cuando lo subís, y a partir de ' +
      'ahí el asistente puede usar esa información para responder preguntas que no estén cubiertas ' +
      'en el árbol de conversación.',
  },
  {
    question: '¿Qué hace el botón "Mejorar con IA"?',
    answer:
      'Aparece cuando estás editando un mensaje del árbol de conversación. Lo apretás y una IA te ' +
      'corrige la ortografía y prolija la redacción de ESE mensaje puntual, para que quede más ' +
      'claro y profesional. No tiene nada que ver con el asistente que le habla a tus pacientes — ' +
      'solo te ayuda a vos a escribir mejor mientras armás el flujo.',
  },
  {
    question: '¿Qué pasa si un paciente quiere hablar con una persona?',
    answer:
      'Si activaste "Permitir atención humana" en Configuración, el asistente detecta cuándo el ' +
      'paciente necesita hablar con alguien del laboratorio (o cuando el pedido es algo que el bot ' +
      'no puede resolver solo) y pausa las respuestas automáticas en esa conversación. Te llega un ' +
      'aviso en "Atención humana" para que la tome un empleado — el bot no vuelve a responder ahí ' +
      'hasta que se resuelva.',
  },
  {
    question: '¿Por qué hay distintos planes y precios?',
    answer:
      'La diferencia entre planes es la cantidad de tokens que incluye cada uno por mes — eso ' +
      'determina, en definitiva, ' +
      'cuántas conversaciones por día podés atender (no hay cobros extra si te pasás). Si tenés pocos pacientes por día, ' +
      'con un plan chico alcanza; si tenés mucho movimiento de WhatsApp, conviene un plan con más ' +
      'cupo. En la página de Precios hay una calculadora que te sugiere cuál te conviene según ' +
      'cuántos pacientes te contactan por día.',
  },
]

function TutorialAccordion() {
  const isMobile = useIsMobile()
  // En el celular arranca todo plegado, para ver la lista entera.
  const [openIndex, setOpenIndex] = useState(isMobile ? null : 0)

  return (
    <div className="divide-y divide-[var(--border)]">
      {TUTORIAL_ITEMS.map((item, index) => {
        const isOpen = openIndex === index
        return (
          <div key={item.question}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : index)}
              className="flex w-full items-center justify-between gap-3 py-3.5 text-left"
            >
              <span className="text-sm font-medium text-[var(--text-strong)]">{item.question}</span>
              <ChevronDown
                size={16}
                className={`shrink-0 text-[var(--muted)] transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {isOpen && <p className="pb-4 text-sm text-[var(--muted)]">{item.answer}</p>}
          </div>
        )
      })}
    </div>
  )
}

// El backend solo acepta BUG / SUGERENCIA / OTRO (Zero.Domain.Enums.FeedbackCategory)
// — "Tengo una consulta" mapea a OTRO, no puede ser un valor propio.
const CATEGORIES = [
  { value: 'BUG', label: 'Encontré un problema' },
  { value: 'SUGERENCIA', label: 'Tengo una sugerencia' },
  { value: 'OTRO', label: 'Tengo una consulta' },
]

export default function LabHelpCenter() {
  const [category, setCategory] = useState('BUG')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const toast = useToast()

  async function handleSubmit(event) {
    event.preventDefault()
    setSending(true)
    try {
      // El laboratorio lo determina el backend a partir del JWT, nunca de acá.
      await submitFeedback({ category, subject, message })
      setSent(true)
      setSubject('')
      setMessage('')
    } catch (err) {
      toast.error(err.message || 'No se pudo enviar tu mensaje. Probá de nuevo en un rato.')
    } finally {
      setSending(false)
    }
  }

  return (
    <LabLayout title="Centro de Ayuda" subtitle="Contactanos o dejanos tu feedback sobre la plataforma">
      <Card className="mb-6 p-6 max-lg:mt-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
            <GraduationCap size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-strong)]">Guía rápida: cómo funciona todo esto</h2>
            <p className="text-xs text-[var(--muted)]">
              Explicado en criollo, sin tecnicismos — pensado para alguien que nunca usó esta plataforma.
            </p>
          </div>
        </div>
        <div className="mt-2">
          <TutorialAccordion />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
              <Mail size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text-strong)]">Contacto directo</p>
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-sm text-[var(--accent)] hover:underline">
                {SUPPORT_EMAIL}
              </a>
            </div>
          </div>
          <p className="mt-4 text-xs text-[var(--muted)]">
            Para algo urgente escribinos directamente por email. Para reportar un problema puntual
            o dejar una sugerencia sobre la plataforma, usá el formulario — queda registrado y el
            equipo de ZeroAutoapp le hace seguimiento.
          </p>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-[var(--text-strong)]">Enviar feedback</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">Contanos qué encontraste o qué te gustaría que agreguemos.</p>

          {sent ? (
            <div className="card-enter mt-6 flex flex-col items-center gap-2 py-6 text-center" role="status">
              <span className="success-pop flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15">
                <CheckCircle2 size={34} className="text-emerald-400" />
              </span>
              <p className="text-base font-semibold text-[var(--text-strong)]">¡Gracias! Ya lo recibimos.</p>
              <p className="max-w-sm text-sm text-[var(--muted)]">
                Le llegó al equipo de ZeroAutoapp. Te respondemos al email de tu cuenta lo antes posible.
              </p>
              <Button variant="outline" className="mt-2 px-4 py-2 text-xs" onClick={() => setSent(false)}>
                Enviar otro mensaje
              </Button>
            </div>
          ) : (
            <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="lab-help-center-categoria" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Categoría</label>
                <select
                  id="lab-help-center-categoria"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lab-help-center-asunto" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Asunto</label>
                <input
                  id="lab-help-center-asunto"
                  required
                  type="text"
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <div>
                <label htmlFor="lab-help-center-mensaje" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Mensaje</label>
                <textarea
                  id="lab-help-center-mensaje"
                  required
                  rows={4}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
                />
              </div>
              <Button type="submit" disabled={sending} className="px-4 py-2.5 text-sm">
                <Send size={16} />
                {sending ? 'Enviando…' : 'Enviar'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </LabLayout>
  )
}
