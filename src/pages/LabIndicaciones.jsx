import { useEffect, useState, useId } from 'react'
import { FlaskConical, Search, Pencil, Plus, Trash2, Save } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import Switch from '../components/ui/Switch.jsx'
import Modal from '../components/ui/Modal.jsx'
import Button from '../components/ui/Button.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import { EditableField } from '../components/settings/ObraSocialEditModal.jsx'
import { useToast } from '../lib/toastContext.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import MobileFooter from '../components/mobile/MobileFooter.jsx'
import MobileIndicaciones from '../components/mobile/MobileIndicaciones.jsx'
import {
  getIndicaciones,
  createIndicacion,
  updateIndicacion,
  deleteIndicacion,
} from '../api/indicacionesService.js'

export function IndicacionesTutorial() {
  return (
    <>
      <p>
        Acá cargás cómo tiene que prepararse el paciente para cada estudio: ayuno, cómo juntar la
        muestra, qué evitar, qué traer. Cuando un paciente pregunta por un estudio, el asistente le
        pasa <strong>estas indicaciones completas</strong>, tal cual las escribiste.
      </p>
      <p>
        Arrancás con las más comunes ya cargadas. Podés <strong>editarlas</strong>,{' '}
        <strong>apagarlas</strong> (el asistente deja de usarlas, pero no se borran),{' '}
        <strong>borrarlas</strong> o <strong>agregar</strong> estudios nuevos.
      </p>
      <p>
        Si un estudio no está en la lista, el asistente no inventa: le dice al paciente que el equipo
        le confirma.
      </p>
      <p className="text-xs text-[var(--muted)]">
        Antes estas indicaciones vivían dentro del Flujo de conversación. Si tu flujo todavía tiene
        la rama "Indicaciones para un estudio especial", podés borrarla de ahí: el asistente ya usa
        lo que cargues acá.
      </p>
    </>
  )
}

const EMPTY = { nombre: '', indicaciones: '', notas: '', habilitada: true }

function IndicacionForm({ initial, onSaved }) {
  const [form, setForm] = useState({
    nombre: initial?.nombre || '',
    indicaciones: initial?.indicaciones || '',
    notas: initial?.notas || '',
    habilitada: initial?.habilitada ?? true,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const nameId = useId()

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSave() {
    setSaving(true)
    setError('')
    const body = {
      nombre: form.nombre.trim(),
      indicaciones: form.indicaciones.trim(),
      notas: form.notas.trim() || null,
      habilitada: form.habilitada,
    }
    try {
      const saved = initial?.id ? await updateIndicacion(initial.id, body) : await createIndicacion(body)
      onSaved(saved, !initial?.id)
    } catch (err) {
      setError(err.message || 'No se pudo guardar. Revisá tu conexión e intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="space-y-5">
        <div>
          <label htmlFor={nameId} className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
            Nombre del estudio
          </label>
          <input
            id={nameId}
            value={form.nombre}
            onChange={(event) => set('nombre', event.target.value)}
            placeholder="Ej: Urocultivo"
            maxLength={120}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <EditableField
          label="Indicaciones para el paciente (ayuno, cómo juntar la muestra, qué evitar, qué traer)"
          value={form.indicaciones}
          onChange={(v) => set('indicaciones', v)}
          rows={5}
        />
        <EditableField
          label="Notas (opcional — excepciones, días u horarios especiales)"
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

      <MobileFooter className="mt-5 flex justify-end">
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || !form.nombre.trim() || !form.indicaciones.trim()}
          className="px-4 py-2.5 text-sm"
        >
          <Save size={16} />
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
      </MobileFooter>
    </>
  )
}

export default function LabIndicaciones() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // null | EMPTY (nueva) | indicación
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const toast = useToast()
  const isMobile = useIsMobile()

  function fetchItems() {
    getIndicaciones()
      .then(setItems)
      .catch((err) => setError(err.message || 'Revisá tu conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }

  useEffect(fetchItems, [])

  function retry() {
    setLoading(true)
    setError('')
    fetchItems()
  }

  function handleSaved(saved, isNew) {
    setItems((prev) => (isNew ? [...prev, saved] : prev.map((i) => (i.id === saved.id ? saved : i))))
    setEditing(null)
    toast.success(isNew ? `"${saved.nombre}" agregada` : `"${saved.nombre}" guardada`)
  }

  async function handleToggle(item, habilitada) {
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, habilitada } : i)))
    try {
      await updateIndicacion(item.id, { ...item, habilitada })
    } catch (err) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)))
      toast.error(err.message || 'No se pudo guardar el cambio.')
    }
  }

  async function confirmDelete() {
    setDeleteBusy(true)
    try {
      await deleteIndicacion(deleting.id)
      setItems((prev) => prev.filter((i) => i.id !== deleting.id))
      toast.success(`"${deleting.nombre}" borrada`)
      setDeleting(null)
    } catch (err) {
      toast.error(err.message || 'No se pudo borrar. Intentá de nuevo.')
    } finally {
      setDeleteBusy(false)
    }
  }

  const visible = items.filter((i) => i.nombre.toLowerCase().includes(query.trim().toLowerCase()))
  const activeCount = items.filter((i) => i.habilitada).length

  const deleteDialog = (
    <ConfirmDialog
      open={!!deleting}
      title="Borrar indicación"
      confirmLabel="Borrar"
      danger
      loading={deleteBusy}
      onCancel={() => setDeleting(null)}
      onConfirm={confirmDelete}
    >
      ¿Borrar las indicaciones de <strong>{deleting?.nombre}</strong>? El asistente va a dejar de
      usarlas. Si solo querés que no las use por un tiempo, mejor apagala con el interruptor.
    </ConfirmDialog>
  )
  const help = (
    <HelpButton title="Cómo funcionan las indicaciones analíticas">
      <IndicacionesTutorial />
    </HelpButton>
  )

  if (isMobile) {
    return (
      <MobileIndicaciones
        help={help}
        items={items}
        visible={visible}
        query={query}
        setQuery={setQuery}
        loading={loading}
        error={error}
        onRetry={retry}
        onToggle={handleToggle}
        onDelete={setDeleting}
        renderForm={(item, close) => (
          <IndicacionForm
            initial={item}
            onSaved={(saved, isNew) => {
              handleSaved(saved, isNew)
              close()
            }}
          />
        )}
      >
        {deleteDialog}
      </MobileIndicaciones>
    )
  }

  return (
    <>
      <LabLayout
        title="Indicaciones analíticas"
        subtitle="Cómo tiene que prepararse el paciente para cada estudio"
        headerActions={help}
      >
        {loading ? (
          <PageLoader />
        ) : error !== '' ? (
          <ErrorState message={error} onRetry={retry} />
        ) : (
          <div className="space-y-5">
            <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                  <FlaskConical size={21} />
                </div>
                <div>
                  <p className="text-lg font-bold text-[var(--text-strong)]">
                    {activeCount} de {items.length} activas
                  </p>
                  <p className="text-sm text-[var(--muted)]">El asistente se las pasa completas al paciente.</p>
                </div>
              </div>
              <Button onClick={() => setEditing(EMPTY)} className="px-4 py-2.5 text-sm">
                <Plus size={16} /> Agregar estudio
              </Button>
            </Card>

            <div className="relative sm:w-72">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar estudio…"
                aria-label="Buscar estudio"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 pl-9 pr-3 text-sm text-[var(--text-strong)] outline-none placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)]"
              />
            </div>

            {visible.length === 0 ? (
              <Card className="p-10 text-center text-sm text-[var(--muted)]">
                {query ? `Ningún estudio coincide con "${query}".` : 'Todavía no hay indicaciones. Agregá la primera.'}
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((item, index) => (
                  <div
                    key={item.id}
                    className={`card-enter flex flex-col rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                      item.habilitada
                        ? 'border-[var(--accent)]/40 bg-[var(--accent)]/5'
                        : 'border-[var(--border)] bg-[var(--surface)] opacity-75'
                    }`}
                    style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-[var(--text-strong)]">{item.nombre}</p>
                        <p className={`mt-0.5 text-xs font-medium ${item.habilitada ? 'text-emerald-400' : 'text-[var(--muted)]'}`}>
                          {item.habilitada ? 'Activa' : 'Apagada'}
                        </p>
                      </div>
                      <Switch
                        checked={item.habilitada}
                        onChange={(value) => handleToggle(item, value)}
                        label={`${item.habilitada ? 'Apagar' : 'Activar'} ${item.nombre}`}
                      />
                    </div>

                    <p className="mt-3 line-clamp-4 flex-1 whitespace-pre-line text-xs text-[var(--muted)]">{item.indicaciones}</p>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(item)}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] py-2 text-sm font-medium text-[var(--text-strong)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <Pencil size={14} /> Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(item)}
                        aria-label={`Borrar ${item.nombre}`}
                        className="flex items-center justify-center rounded-xl border border-[var(--border)] px-3 py-2 text-[var(--muted)] transition-colors hover:border-red-400 hover:text-red-400"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </LabLayout>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? `Editar "${editing.nombre}"` : 'Agregar estudio'}
        size="lg"
      >
        {editing && <IndicacionForm key={editing.id || 'nueva'} initial={editing.id ? editing : null} onSaved={handleSaved} />}
      </Modal>

      {deleteDialog}
    </>
  )
}
