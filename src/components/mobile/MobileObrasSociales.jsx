import { Check, CheckCheck, KeyRound, Plus, Trash2, X } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Button from '../ui/Button.jsx'
import Modal from '../ui/Modal.jsx'
import Switch from '../ui/Switch.jsx'
import PageLoader from '../ui/PageLoader.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import { ObraSocialEditForm } from '../settings/ObraSocialEditModal.jsx'
import { Empty, IconButton, Row, SearchBar } from './ui.jsx'
import { useCloseWhenMissing, useScreenParams } from '../../lib/useScreenParams.js'

export default function MobileObrasSociales({
  help, items, visible, filters, filter, setFilter, query, setQuery, activeCount, total, saveState,
  loading, error, onRetry, setHabilitada, onToggleToken, onRestore, onSaved, onDelete, onCreate, children,
}) {
  const { params, open, close, closeAll } = useScreenParams()
  const sheet = params.get('hoja')
  const item = items.find((o) => o.id === params.get('ver') && !o.oculta) ?? null
  useCloseWhenMissing(!loading && error === '' && params.has('ver') && !item, closeAll)
  const scope = query || filter !== 'todas' ? 'estas' : 'todas'
  const editable = visible.filter((o) => !o.oculta).map((o) => o.id)

  function setAll(value) {
    setHabilitada(editable, value)
    close()
  }

  const detail = item && {
    key: item.id,
    title: item.nombre,
    onBack: close,
    actions: <IconButton icon={Trash2} label={`Borrar ${item.nombre}`} onClick={() => onDelete(item)} />,
    content: (
      <>
        <Row
          title="Activa"
          trailing={<Switch checked={item.habilitada} onChange={(value) => setHabilitada([item.id], value)} label={`Activar ${item.nombre}`} />}
        />
        <Row
          title="Pide token"
          trailing={<Switch checked={item.requiereToken} onChange={() => onToggleToken(item)} label={`${item.nombre} pide token`} />}
        />
        <ObraSocialEditForm
          key={item.id}
          obraSocial={item}
          onSaved={(updated) => {
            onSaved(updated)
            close()
          }}
        />
      </>
    ),
  }

  return (
    <LabLayout
      title="Obras sociales"
      mobileDetail={detail}
      headerActions={
        <>
          {help}
          <IconButton icon={Plus} label="Agregar obra social" onClick={onCreate} />
          <IconButton label="Más opciones" onClick={() => open({ hoja: 'opciones' })} />
        </>
      }
    >
      {loading ? (
        <PageLoader />
      ) : error !== '' ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <>
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Buscar obra social"
            onFilter={() => open({ hoja: 'filtros' })}
            filtered={filter !== 'todas'}
          />
          <p className="flex justify-between py-1.5 text-sm text-[var(--muted)]" aria-live="polite">
            <span>
              {filter === 'todas' ? `${activeCount} de ${total} activas` : `${filters.find((f) => f.id === filter)?.label}: ${visible.length}`}
            </span>
            <span>{saveState === 'saving' ? 'Guardando…' : saveState === 'saved' ? 'Guardado' : ''}</span>
          </p>
          {visible.length === 0 && <Empty>No hay obras sociales para mostrar.</Empty>}
          {visible.map((o) =>
            o.oculta ? (
              <Row
                key={o.id}
                title={o.nombre}
                trailing={<Button variant="outline" className="min-h-11 shrink-0" onClick={() => onRestore(o)}>Restaurar</Button>}
              />
            ) : (
              <Row
                key={o.id}
                title={o.nombre}
                right={o.requiereToken && <KeyRound size={17} aria-label="Pide token" />}
                chevron={false}
                onClick={() => open({ ver: o.id })}
                trailing={<Switch checked={o.habilitada} onChange={(value) => setHabilitada([o.id], value)} label={`Activar ${o.nombre}`} />}
              />
            ),
          )}
        </>
      )}

      <Modal open={sheet === 'filtros'} onClose={close} title="Mostrar">
        {filters.map((f) => (
          <Row
            key={f.id}
            title={f.label}
            chevron={false}
            right={filter === f.id && <Check size={20} className="text-[var(--accent)]" aria-label="Elegido" />}
            onClick={() => {
              setFilter(f.id)
              close()
            }}
          />
        ))}
      </Modal>
      <Modal open={sheet === 'opciones'} onClose={close} title="Obras sociales">
        <Row icon={CheckCheck} title={`Activar ${scope}`} right={String(editable.length)} chevron={false} disabled={editable.length === 0} onClick={() => setAll(true)} />
        <Row icon={X} title={`Desactivar ${scope}`} right={String(editable.length)} chevron={false} disabled={editable.length === 0} onClick={() => setAll(false)} />
      </Modal>
      {children}
    </LabLayout>
  )
}
