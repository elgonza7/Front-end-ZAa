import { Download, MessageCircle, Users } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Button from '../ui/Button.jsx'
import Modal from '../ui/Modal.jsx'
import PageLoader from '../ui/PageLoader.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import MobileFooter from './MobileFooter.jsx'
import { DataRow, Empty, IconButton, Row, SearchBar } from './ui.jsx'
import { useScreenParams } from '../../lib/useScreenParams.js'

const fieldClass =
  'mt-1.5 h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--text-strong)] outline-none focus:border-[var(--accent)]'

export default function MobilePatients({ help, patients, visible, obrasSociales, filters, setFilter, clearFilters, loading, error, onRetry, onDownload, formatDate, capitalize }) {
  const { params, open, close } = useScreenParams()
  const sheet = params.get('hoja')
  const patient = patients.find((p) => p.phone === params.get('ver')) ?? null
  const filtered = Boolean(filters.obraSocial || filters.from || filters.to)

  const detail = patient && {
    key: patient.phone,
    title: patient.name || 'Sin nombre',
    onBack: close,
    content: (
      <>
        <DataRow label="DNI" value={patient.dni} />
        <DataRow label="Obra social" value={patient.obraSocial} />
        <DataRow label="Teléfono" value={`+${patient.phone}`} />
        <DataRow label="Último tema" value={capitalize(patient.lastTopic)} />
        <DataRow label="Último contacto" value={formatDate(patient.lastContactAt)} />
        <DataRow label="Primer contacto" value={formatDate(patient.firstContactAt)} />
        <DataRow label="Mensajes" value={String(patient.messageCount)} />
        {patient.openRequests > 0 && <DataRow label="Pedido" value="Abierto" />}
        <MobileFooter>
          <Button as="a" href={`https://wa.me/${patient.phone}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} /> Abrir WhatsApp
          </Button>
        </MobileFooter>
      </>
    ),
  }

  return (
    <LabLayout
      title="Pacientes"
      headerActions={
        <>
          {help}
          <IconButton label="Más opciones" onClick={() => open({ hoja: 'opciones' })} />
        </>
      }
      mobileDetail={detail}
    >
      {loading ? (
        <PageLoader />
      ) : error !== '' ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <>
          <SearchBar
            value={filters.query}
            onChange={(value) => setFilter('query', value)}
            placeholder="Nombre, DNI o teléfono"
            onFilter={() => open({ hoja: 'filtros' })}
            filtered={filtered}
          />
          {visible.length === 0 && (
            <Empty icon={Users}>
              {patients.length === 0 ? 'Todavía no le escribió nadie a tu laboratorio.' : 'Ningún paciente coincide.'}
            </Empty>
          )}
          {visible.map((p) => (
            <Row
              key={p.phone}
              title={p.name || 'Sin nombre'}
              subtitle={[p.obraSocial, p.dni ? `DNI ${p.dni}` : `+${p.phone}`].filter(Boolean).join(' · ')}
              right={p.openRequests > 0 && <span className="font-medium text-[var(--accent)]">Pendiente</span>}
              onClick={() => open({ ver: p.phone })}
            />
          ))}
        </>
      )}

      <Modal open={sheet === 'filtros'} onClose={close} title="Filtros">
        <label className="block text-sm text-[var(--muted)]">
          Obra social
          <select value={filters.obraSocial} onChange={(event) => setFilter('obraSocial', event.target.value)} className={fieldClass}>
            <option value="">Todas</option>
            {obrasSociales.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="block min-w-0 text-sm text-[var(--muted)]">
            Desde
            <input type="date" value={filters.from} onChange={(event) => setFilter('from', event.target.value)} className={fieldClass} />
          </label>
          <label className="block min-w-0 text-sm text-[var(--muted)]">
            Hasta
            <input type="date" value={filters.to} onChange={(event) => setFilter('to', event.target.value)} className={fieldClass} />
          </label>
        </div>
        <div className="mt-6 flex gap-2.5">
          {filtered && <Button variant="outline" className="min-h-12 flex-1" onClick={clearFilters}>Limpiar</Button>}
          <Button className="min-h-12 flex-1" onClick={close}>
            Ver {visible.length} {visible.length === 1 ? 'paciente' : 'pacientes'}
          </Button>
        </div>
      </Modal>

      <Modal open={sheet === 'opciones'} onClose={close} title="Pacientes">
        <Row
          icon={Download}
          title="Descargar para Excel"
          right={String(visible.length)}
          chevron={false}
          disabled={visible.length === 0}
          onClick={() => {
            onDownload()
            close()
          }}
        />
      </Modal>
    </LabLayout>
  )
}
