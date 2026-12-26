import { useCallback, useEffect, useRef, useState } from 'react'
import { Stethoscope, Search, Pencil, CheckCircle2, Loader2, Sparkles, ClipboardList, CalendarCheck, StickyNote, Plus, Trash2, RotateCcw, KeyRound } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import Switch from '../components/ui/Switch.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ObraSocialEditModal, { ObraSocialCreateModal } from '../components/settings/ObraSocialEditModal.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import Button from '../components/ui/Button.jsx'
import { useToast } from '../lib/toastContext.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import MobileObrasSociales from '../components/mobile/MobileObrasSociales.jsx'
import { getObrasSociales, updateObrasSociales, deleteObraSocial, restoreObraSocial, setObraSocialRequiereToken } from '../api/obrasSocialesService.js'

// Cuánto se espera después del último interruptor tocado antes de guardar:
// si el laboratorio prende/apaga varias seguidas, se manda un solo pedido.
const AUTOSAVE_DELAY_MS = 700

const FILTERS = [
  { id: 'todas', label: 'Todas' },
  { id: 'activas', label: 'Activas' },
  { id: 'inactivas', label: 'Inactivas' },
  { id: 'personalizadas', label: 'Personalizadas' },
  { id: 'propias', label: 'Agregadas por mí' },
  { id: 'ocultas', label: 'Borradas' },
]

function matchesFilter(obraSocial, filter) {
  // Las del catálogo que el laboratorio "borró" solo se ven en su filtro, para poder restaurarlas.
  if (filter === 'ocultas') return obraSocial.oculta
  if (obraSocial.oculta) return false
  if (filter === 'propias') return obraSocial.propia
  if (filter === 'activas') return obraSocial.habilitada
  if (filter === 'inactivas') return !obraSocial.habilitada
  if (filter === 'personalizadas') return obraSocial.personalizado
  return true
}

export function ObrasSocialesTutorial() {
  return (
    <>
      <p>
        Acá elegís qué obras sociales y prepagas acepta tu laboratorio. El asistente solo va a
        hablar de las que estén <strong>activas</strong>: si un paciente nombra una inactiva, le
        pide la orden médica y avisa que el equipo la confirma a mano, en vez de inventar requisitos.
      </p>
      <p>
        Prendé o apagá cada una con su interruptor: <strong>se guarda solo</strong>, no hay que tocar
        ningún botón.
      </p>
      <p>
        Con <strong>"Editar requisitos"</strong> escribís lo que pide tu laboratorio para esa obra
        social (qué traer, qué autorizar, excepciones). Solo cambia para tu cuenta.
      </p>
      <p>
        Si te falta una, tocá <strong>"Agregar obra social"</strong>. Con el tacho la borrás: si es
        una que agregaste vos, se elimina; si es de la lista general, se esconde y la podés
        recuperar desde el filtro <strong>"Borradas"</strong>.
      </p>
      <p>
        Cuando el paciente nombra su obra social, el asistente le pasa <strong>todos</strong> los
        requisitos que cargues acá (número de afiliado, token, fotos…), sin resumir.
      </p>
    </>
  )
}

function Preview({ icon: Icon, label, text }) {
  if (!text) return null
  return (
    <p className="flex gap-1.5 text-xs text-[var(--muted)]">
      <Icon size={13} className="mt-0.5 shrink-0 text-[var(--accent)]/80" />
      <span className="line-clamp-2">
        <span className="font-medium text-[var(--text)]">{label}:</span> {text}
      </span>
    </p>
  )
}

export default function LabObrasSociales() {
  const [obrasSociales, setObrasSociales] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('todas')
  const [saveState, setSaveState] = useState('idle') // idle | saving | saved
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const saveTimer = useRef(null)
  // Cambios todavía no guardados: id -> habilitada.
  const pendingChanges = useRef(new Map())
  const toast = useToast()
  const isMobile = useIsMobile()

  function fetchObrasSociales() {
    getObrasSociales()
      .then(setObrasSociales)
      .catch((err) => setError(err.message || 'Revisá tu conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }

  useEffect(fetchObrasSociales, [])

  function retryLoad() {
    setLoading(true)
    setError('')
    fetchObrasSociales()
  }

  function takePendingChanges() {
    const changes = [...pendingChanges.current]
    pendingChanges.current = new Map()
    return {
      habilitar: changes.filter(([, on]) => on).map(([id]) => id),
      deshabilitar: changes.filter(([, on]) => !on).map(([id]) => id),
    }
  }

  const scheduleSave = useCallback(() => {
    clearTimeout(saveTimer.current)
    setSaveState('saving')
    saveTimer.current = setTimeout(async () => {
      saveTimer.current = null
      const { habilitar, deshabilitar } = takePendingChanges()
      try {
        const updated = await updateObrasSociales(habilitar, deshabilitar)
        // Si mientras tanto tocaron otra, no pisar lo que se ve en pantalla.
        if (pendingChanges.current.size === 0) setObrasSociales(updated)
        setSaveState('saved')
      } catch (err) {
        setSaveState('idle')
        toast.error(err.message || 'No se pudieron guardar los cambios. Revisá tu conexión.')
        fetchObrasSociales()
      }
    }, AUTOSAVE_DELAY_MS)
  }, [toast])

  // Al salir de la pantalla (o cerrar la pestaña) antes de los 700 ms, se
  // guarda igual: antes el cambio se perdía sin aviso.
  useEffect(() => {
    function flush() {
      if (pendingChanges.current.size === 0) return
      clearTimeout(saveTimer.current)
      const { habilitar, deshabilitar } = takePendingChanges()
      updateObrasSociales(habilitar, deshabilitar, { keepalive: true }).catch(() => {})
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  function setHabilitada(ids, habilitada) {
    for (const id of ids) pendingChanges.current.set(id, habilitada)
    setObrasSociales((prev) => prev.map((o) => (ids.includes(o.id) ? { ...o, habilitada } : o)))
    scheduleSave()
  }

  function handleCreated(created) {
    setObrasSociales((prev) => [...prev, created])
    setCreating(false)
    setFilter('todas')
    setQuery('')
    toast.success(`${created.nombre} agregada y activa`)
  }

  async function confirmDelete() {
    setDeleteBusy(true)
    try {
      await deleteObraSocial(deleting.id)
      setObrasSociales((prev) =>
        deleting.propia
          ? prev.filter((o) => o.id !== deleting.id)
          : prev.map((o) => (o.id === deleting.id ? { ...o, oculta: true, habilitada: false } : o)),
      )
      toast.success(`${deleting.nombre} borrada`)
      setDeleting(null)
    } catch (err) {
      toast.error(err.message || 'No se pudo borrar. Intentá de nuevo.')
    } finally {
      setDeleteBusy(false)
    }
  }

  async function handleRestore(obraSocial) {
    try {
      const restored = await restoreObraSocial(obraSocial.id)
      setObrasSociales((prev) => prev.map((o) => (o.id === restored.id ? restored : o)))
      toast.success(`${restored.nombre} restaurada y activa`)
    } catch (err) {
      toast.error(err.message || 'No se pudo restaurar. Intentá de nuevo.')
    }
  }

  async function handleToggleToken(obraSocial) {
    try {
      const updated = await setObraSocialRequiereToken(obraSocial.id, !obraSocial.requiereToken)
      setObrasSociales((prev) => prev.map((o) => (o.id === updated.id ? { ...o, requiereToken: updated.requiereToken, requiereTokenOverride: updated.requiereTokenOverride } : o)))
      toast.success(updated.requiereToken ? `${obraSocial.nombre}: pide token` : `${obraSocial.nombre}: no pide token`)
    } catch (err) {
      toast.error(err.message || 'No se pudo guardar. Intentá de nuevo.')
    }
  }

  function handleTextoSaved(updated) {
    setObrasSociales((prev) => prev.map((o) => (o.id === updated.id ? updated : o)))
    setEditing(null)
    toast.success(`Requisitos de ${updated.nombre} guardados`)
  }

  const visible = obrasSociales.filter(
    (o) => matchesFilter(o, filter) && o.nombre.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const listed = obrasSociales.filter((o) => !o.oculta)
  const activeCount = listed.filter((o) => o.habilitada).length
  const percent = listed.length ? Math.round((activeCount / listed.length) * 100) : 0

  const dialogs = (
    <>
      <ObraSocialCreateModal open={creating} onClose={() => setCreating(false)} onCreated={handleCreated} />
      <ConfirmDialog
        open={!!deleting}
        title="Borrar obra social"
        confirmLabel="Borrar"
        danger
        loading={deleteBusy}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      >
        {deleting?.propia ? (
          <>¿Borrar <strong>{deleting?.nombre}</strong>? Se elimina con sus requisitos y el asistente deja de usarla.</>
        ) : (
          <>
            ¿Borrar <strong>{deleting?.nombre}</strong> de tu lista? El asistente deja de usarla. Como es
            de la lista general, la podés recuperar cuando quieras desde el filtro "Borradas".
          </>
        )}
      </ConfirmDialog>
    </>
  )
  const help = (
    <HelpButton title="Cómo funcionan las obras sociales">
      <ObrasSocialesTutorial />
    </HelpButton>
  )

  if (isMobile) {
    return (
      <MobileObrasSociales
        help={help}
        items={obrasSociales}
        visible={visible}
        filters={FILTERS}
        filter={filter}
        setFilter={setFilter}
        query={query}
        setQuery={setQuery}
        activeCount={activeCount}
        total={listed.length}
        saveState={saveState}
        loading={loading}
        error={error}
        onRetry={retryLoad}
        setHabilitada={setHabilitada}
        onToggleToken={handleToggleToken}
        onRestore={handleRestore}
        onSaved={handleTextoSaved}
        onDelete={setDeleting}
        onCreate={() => setCreating(true)}
      >
        {dialogs}
      </MobileObrasSociales>
    )
  }

  return (
    <>
      <LabLayout
        title="Obras sociales"
        subtitle="Elegí cuáles aceptás y qué le pedís al paciente en cada una"
        headerActions={help}
      >
        {loading ? (
          <PageLoader />
        ) : error !== '' ? (
          <ErrorState message={error} onRetry={retryLoad} />
        ) : (
          <div className="space-y-5">
            <Card className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                    <Stethoscope size={21} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-[var(--text-strong)]">
                      {activeCount} de {listed.length} activas
                    </p>
                    <p className="text-sm text-[var(--muted)]">El asistente solo habla de las activas.</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm" aria-live="polite">
                  {saveState === 'saving' && (
                    <span className="flex items-center gap-1.5 text-[var(--muted)]">
                      <Loader2 size={15} className="animate-spin" /> Guardando…
                    </span>
                  )}
                  {saveState === 'saved' && (
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <CheckCircle2 size={15} /> Cambios guardados
                    </span>
                  )}
                  <Button onClick={() => setCreating(true)} className="px-4 py-2 text-sm">
                    <Plus size={16} /> Agregar obra social
                  </Button>
                </div>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--bg)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[#FCEABB] transition-all duration-500"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </Card>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setFilter(option.id)}
                    aria-pressed={filter === option.id}
                    className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      filter === option.id
                        ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--muted)] hover:text-[var(--text-strong)]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative sm:w-64">
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar obra social…"
                    aria-label="Buscar obra social"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 pl-9 pr-3 text-sm text-[var(--text-strong)] outline-none placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setHabilitada(visible.filter((o) => !o.oculta).map((o) => o.id), true)}
                    className="flex-1 rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-medium text-[var(--text-strong)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Activar {query || filter !== 'todas' ? 'estas' : 'todas'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHabilitada(visible.map((o) => o.id), false)}
                    className="flex-1 rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--text-strong)]"
                  >
                    Desactivar {query || filter !== 'todas' ? 'estas' : 'todas'}
                  </button>
                </div>
              </div>
            </div>

            {visible.length === 0 ? (
              <Card className="p-10 text-center text-sm text-[var(--muted)]">
                {query ? `Ninguna obra social coincide con "${query}".` : 'No hay obras sociales en este filtro.'}
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {visible.map((obraSocial, index) => (
                  <div
                    key={obraSocial.id}
                    className={`card-enter flex flex-col rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                      obraSocial.habilitada
                        ? 'border-[var(--accent)]/40 bg-[var(--accent)]/5'
                        : 'border-[var(--border)] bg-[var(--surface)] opacity-75'
                    }`}
                    style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-[var(--text-strong)]">{obraSocial.nombre}</p>
                        <p className={`mt-0.5 text-xs font-medium ${obraSocial.habilitada ? 'text-emerald-400' : 'text-[var(--muted)]'}`}>
                          {obraSocial.oculta ? 'Borrada' : obraSocial.habilitada ? 'Activa' : 'Inactiva'}
                          {obraSocial.propia && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-sky-400/15 px-1.5 py-0.5 text-sky-300">
                              <Plus size={11} /> Agregada por vos
                            </span>
                          )}
                          {obraSocial.personalizado && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[var(--accent)]/15 px-1.5 py-0.5 text-[var(--accent-soft)]">
                              <Sparkles size={11} /> Personalizada
                            </span>
                          )}
                        </p>
                      </div>
                      {!obraSocial.oculta && (
                        <Switch
                          checked={obraSocial.habilitada}
                          onChange={(value) => setHabilitada([obraSocial.id], value)}
                          label={`${obraSocial.habilitada ? 'Desactivar' : 'Activar'} ${obraSocial.nombre}`}
                        />
                      )}
                    </div>

                    {!obraSocial.oculta && (
                      <button
                        type="button"
                        onClick={() => handleToggleToken(obraSocial)}
                        aria-pressed={obraSocial.requiereToken}
                        title="Si pide token, al cargar la orden pasa a la pantalla Tokens"
                        className={`mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                          obraSocial.requiereToken
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                            : 'border-[var(--border)] text-[var(--muted)] hover:text-[var(--text-strong)]'
                        }`}
                      >
                        <KeyRound size={12} /> {obraSocial.requiereToken ? 'Pide token' : 'No pide token'}
                      </button>
                    )}

                    <div className="mt-3 flex-1 space-y-1.5">
                      <Preview icon={ClipboardList} label="Para autorizar" text={obraSocial.requisitosRegistro} />
                      <Preview icon={CalendarCheck} label="El día del estudio" text={obraSocial.requisitosEstudio} />
                      <Preview icon={StickyNote} label="Notas" text={obraSocial.notas} />
                    </div>

                    {obraSocial.oculta ? (
                      <button
                        type="button"
                        onClick={() => handleRestore(obraSocial)}
                        className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] py-2 text-sm font-medium text-[var(--text-strong)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <RotateCcw size={14} /> Restaurar
                      </button>
                    ) : (
                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(obraSocial)}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] py-2 text-sm font-medium text-[var(--text-strong)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                        >
                          <Pencil size={14} /> Editar requisitos
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(obraSocial)}
                          aria-label={`Borrar ${obraSocial.nombre}`}
                          className="flex items-center justify-center rounded-xl border border-[var(--border)] px-3 py-2 text-[var(--muted)] transition-colors hover:border-red-400 hover:text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </LabLayout>
      <ObraSocialEditModal obraSocial={editing} onClose={() => setEditing(null)} onSaved={handleTextoSaved} />
      {dialogs}
    </>
  )
}
