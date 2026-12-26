import { Plus, Trash2 } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Switch from '../ui/Switch.jsx'
import PageLoader from '../ui/PageLoader.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import { Empty, IconButton, Row, SearchBar } from './ui.jsx'
import { useCloseWhenMissing, useScreenParams } from '../../lib/useScreenParams.js'

export default function MobileIndicaciones({ help, items, visible, query, setQuery, loading, error, onRetry, onToggle, onDelete, renderForm, children }) {
  const { params, open, close, closeAll } = useScreenParams()
  const id = params.get('ver')
  const isNew = id === 'nueva'
  const item = items.find((i) => i.id === id) ?? null
  useCloseWhenMissing(!loading && error === '' && id !== null && !isNew && !item, closeAll)

  const detail = (item || isNew) && {
    key: id,
    title: isNew ? 'Agregar estudio' : item.nombre,
    onBack: close,
    actions: item && <IconButton icon={Trash2} label={`Borrar ${item.nombre}`} onClick={() => onDelete(item)} />,
    content: <div className="pt-4">{renderForm(item, close)}</div>,
  }

  return (
    <LabLayout
      title="Indicaciones"
      mobileDetail={detail || undefined}
      headerActions={
        <>
          {help}
          <IconButton icon={Plus} label="Agregar estudio" onClick={() => open({ ver: 'nueva' })} />
        </>
      }
    >
      {loading ? (
        <PageLoader />
      ) : error !== '' ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <>
          <SearchBar value={query} onChange={setQuery} placeholder="Buscar estudio" />
          {visible.length === 0 && (
            <Empty>{query ? 'Ningún estudio coincide.' : 'Todavía no hay indicaciones. Agregá la primera con +.'}</Empty>
          )}
          {visible.map((i) => (
            <Row
              key={i.id}
              title={i.nombre}
              chevron={false}
              onClick={() => open({ ver: i.id })}
              trailing={<Switch checked={i.habilitada} onChange={(value) => onToggle(i, value)} label={`Activar ${i.nombre}`} />}
            />
          ))}
        </>
      )}
      {children}
    </LabLayout>
  )
}
