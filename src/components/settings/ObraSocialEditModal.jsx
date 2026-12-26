import { useEffect, useRef, useState, useId } from 'react'
import { RotateCcw, Save, Sparkles } from 'lucide-react'
import Modal from '../ui/Modal.jsx'
import MobileFooter from '../mobile/MobileFooter.jsx'
import Button from '../ui/Button.jsx'
import InfoTooltip from '../ui/InfoTooltip.jsx'
import { improveMessage } from '../../api/aiService.js'
import { updateObraSocialTexto, resetObraSocialTexto, createObraSocial } from '../../api/obrasSocialesService.js'

// Un campo de texto + botón "Mejorar con IA", igual al que ya usa el editor
// del flujo de conversación (FlowNodeEditor): acorta el texto para gastar
// menos tokens sin sacar información médica/administrativa relevante — el
// propio prompt del backend ya cuida eso (ver GeminiClient.ImproveTextAsync).
export function EditableField({ label, value, onChange, rows = 3 }) {
  const [improving, setImproving] = useState(false)
  const [tokensConsumed, setTokensConsumed] = useState(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value])

  const fieldId = useId()

  async function handleImprove() {
    if (!value.trim()) return
    setImproving(true)
    try {
      const { text, tokensConsumed: used } = await improveMessage(value)
      onChange(text)
      setTokensConsumed(used ?? null)
    } finally {
      setImproving(false)
    }
  }

  return (
    <div>
      <label htmlFor={fieldId} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">{label}</label>
      <textarea
        id={fieldId}
        ref={textareaRef}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-y overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
        style={{ minHeight: rows * 26 }}
      />
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="px-3 py-1.5 text-xs"
          onClick={handleImprove}
          disabled={improving || !value.trim()}
        >
          <Sparkles size={13} />
          {improving ? 'Mejorando…' : 'Mejorar con IA'}
        </Button>
        <InfoTooltip text="Corrige ortografía y acorta el texto con IA para gastar menos tokens, sin sacar datos médicos o administrativos importantes. Siempre podés seguir editando el resultado." />
        {tokensConsumed !== null && (
          <span className="text-xs text-[var(--muted)]">
            Consumió <span className="text-[var(--text-strong)]">{tokensConsumed.toLocaleString()} tokens</span>
          </span>
        )}
      </div>
    </div>
  )
}

// Formulario en un componente aparte, montado con key={obraSocial.id}, para
// que el estado arranque de cero en cada obra social sin necesitar un efecto
// que lo resetee a mano.
export function ObraSocialEditForm({ obraSocial, onSaved }) {
  const [form, setForm] = useState({
    requisitosRegistro: obraSocial.requisitosRegistro || '',
    requisitosEstudio: obraSocial.requisitosEstudio || '',
    notas: obraSocial.notas || '',
  })
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState('')

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const updated = await updateObraSocialTexto(obraSocial.id, {
        requisitosRegistro: form.requisitosRegistro.trim(),
        requisitosEstudio: form.requisitosEstudio.trim(),
        notas: form.notas.trim() || null,
      })
      onSaved(updated)
    } catch (err) {
      setError(err.message || 'No se pudo guardar. Revisá tu conexión e intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  async function handleReset() {
    setResetting(true)
    setError('')
    try {
      const updated = await resetObraSocialTexto(obraSocial.id)
      onSaved(updated)
    } catch (err) {
      setError(err.message || 'No se pudo restaurar. Intentá de nuevo.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <>
      <p className="m-hide text-xs text-[var(--muted)]">
        {obraSocial.propia
          ? 'Esta obra social la agregó tu laboratorio. El asistente le pasa estos requisitos completos al paciente.'
          : 'Este texto es solo para tu laboratorio — no afecta a los demás. Dejalo como está si te sirve el genérico, o ajustalo si tenés reglas propias para esta cobertura.'}
      </p>

      <div className="mt-4 space-y-5">
        <EditableField
          label="Para autorizar y cargar la orden (qué pedirle al paciente)"
          value={form.requisitosRegistro}
          onChange={(v) => set('requisitosRegistro', v)}
        />
        <EditableField
          label="El día del estudio (qué tiene que traer)"
          value={form.requisitosEstudio}
          onChange={(v) => set('requisitosEstudio', v)}
        />
        <EditableField
          label="Notas (excepciones, coseguros, planes no habilitados — opcional)"
          value={form.notas}
          onChange={(v) => set('notas', v)}
          rows={2}
        />
      </div>

      {error && (
        <p className="mt-4 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}

      <MobileFooter className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {obraSocial.personalizado ? (
          <Button type="button" variant="outline" className="px-3 py-2 text-xs" onClick={handleReset} disabled={resetting}>
            <RotateCcw size={14} />
            {resetting ? 'Restaurando…' : 'Restaurar el del catálogo'}
          </Button>
        ) : (
          <span />
        )}
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || !form.requisitosRegistro.trim() || !form.requisitosEstudio.trim()}
          className="px-4 py-2.5 text-sm"
        >
          <Save size={16} />
          {saving ? 'Guardando…' : obraSocial.propia ? 'Guardar' : 'Guardar personalización'}
        </Button>
      </MobileFooter>
    </>
  )
}

// Edita el texto que el asistente usa para UNA obra social puntual, propio
// de este laboratorio — si nunca lo tocó, se ven (y se pueden editar) los
// valores del catálogo general como punto de partida.
export default function ObraSocialEditModal({ obraSocial, onClose, onSaved }) {
  const title = obraSocial ? `${obraSocial.propia ? 'Editar' : 'Personalizar'} "${obraSocial.nombre}"` : ''
  return (
    <Modal open={!!obraSocial} onClose={onClose} title={title} size="lg">
      {obraSocial && <ObraSocialEditForm key={obraSocial.id} obraSocial={obraSocial} onSaved={onSaved} />}
    </Modal>
  )
}

// Alta de una obra social que no está en el catálogo, solo para este laboratorio.
function ObraSocialCreateForm({ onCreated }) {
  const [form, setForm] = useState({ nombre: '', requisitosRegistro: '', requisitosEstudio: '', notas: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const nameId = useId()

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const created = await createObraSocial({
        nombre: form.nombre.trim(),
        requisitosRegistro: form.requisitosRegistro.trim(),
        requisitosEstudio: form.requisitosEstudio.trim(),
        notas: form.notas.trim() || null,
      })
      onCreated(created)
    } catch (err) {
      setError(err.message || 'No se pudo guardar. Revisá tu conexión e intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <p className="text-xs text-[var(--muted)]">
        Se agrega solo para tu laboratorio y queda activa. Escribí todo lo que el asistente tiene que
        pedirle al paciente: número de afiliado, token, fotos, fechas — se lo pasa completo.
      </p>
      <div className="mt-4 space-y-5">
        <div>
          <label htmlFor={nameId} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
            Nombre de la obra social o prepaga
          </label>
          <input
            id={nameId}
            value={form.nombre}
            onChange={(event) => set('nombre', event.target.value)}
            placeholder="Ej: OSPRERA"
            maxLength={120}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <EditableField
          label="Para autorizar y cargar la orden (qué pedirle al paciente)"
          value={form.requisitosRegistro}
          onChange={(v) => set('requisitosRegistro', v)}
        />
        <EditableField
          label="El día del estudio (qué tiene que traer)"
          value={form.requisitosEstudio}
          onChange={(v) => set('requisitosEstudio', v)}
        />
        <EditableField
          label="Notas (excepciones, coseguros, planes no habilitados — opcional)"
          value={form.notas}
          onChange={(v) => set('notas', v)}
          rows={2}
        />
      </div>
      {error && (
        <p className="mt-4 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
      <div className="mt-5 flex justify-end">
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || !form.nombre.trim() || !form.requisitosRegistro.trim() || !form.requisitosEstudio.trim()}
          className="px-4 py-2.5 text-sm"
        >
          <Save size={16} />
          {saving ? 'Guardando…' : 'Agregar obra social'}
        </Button>
      </div>
    </>
  )
}

export function ObraSocialCreateModal({ open, onClose, onCreated }) {
  return (
    <Modal open={open} onClose={onClose} title="Agregar obra social" size="lg">
      {open && <ObraSocialCreateForm onCreated={onCreated} />}
    </Modal>
  )
}
