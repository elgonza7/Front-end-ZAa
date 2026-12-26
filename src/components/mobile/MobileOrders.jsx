import { ChevronRight, ClipboardCheck, Copy, KeyRound, MessageCircle, Send, Undo2, Upload } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Button from '../ui/Button.jsx'
import Modal from '../ui/Modal.jsx'
import PageLoader from '../ui/PageLoader.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import MobileFooter from './MobileFooter.jsx'
import { DataRow, Empty, IconButton, Row, Tabs, TextBlock } from './ui.jsx'
import { AUTH_STATUS } from '../../api/authorizationsService.js'
import { timeAgo } from '../../lib/timeAgo.js'
import { useCloseWhenMissing, useScreenParams } from '../../lib/useScreenParams.js'

const EMPTY_TEXT = {
  [AUTH_STATUS.pending]: 'No hay órdenes por cargar.',
  [AUTH_STATUS.loaded]: 'No hay órdenes esperando a la obra social.',
  [AUTH_STATUS.done]: 'No hay órdenes autorizadas en los últimos 7 días.',
}

export function OrderData({ item }) {
  return (
    <>
      <DataRow label="Obra social" value={item.obraSocial} />
      <DataRow label="Afiliado" value={item.numeroAfiliado} />
      <DataRow label="DNI" value={item.dni} />
      <DataRow label="Nacimiento" value={item.fechaNacimiento} />
      <DataRow label="Teléfono" value={item.telefonoContacto || item.phone} />
      <DataRow label="Mail" value={item.email} />
      <TextBlock label="Estudios">{item.detalle}</TextBlock>
      <TextBlock label={`Último mensaje · ${timeAgo(item.waitingSince)}`}>{item.lastMessage}</TextBlock>
    </>
  )
}

export default function MobileOrders({ help, tabs, tab, setTab, counts, items, listed, waitingTokens, loading, error, onRetry, busyId, changeStatus, onCopy, onNotify, children }) {
  const { params, open, swap, close, closeAll } = useScreenParams()
  const item = listed.find((i) => i.id === params.get('ver')) ?? null
  useCloseWhenMissing(!loading && error === '' && params.has('ver') && !item, closeAll)
  const siblings = item ? listed.filter((i) => i.status === item.status) : []
  const next = item ? siblings[siblings.indexOf(item) + 1] : null
  const busy = item !== null && busyId === item.id

  async function act(status, message, extra) {
    if (await changeStatus(item, status, message, extra)) closeAll()
  }

  function notify() {
    onNotify(item)
    if (params.get('hoja')) close()
  }

  const detail = item && {
    key: item.id,
    title: item.patientName,
    onBack: close,
    actions: (
      <>
        <IconButton icon={MessageCircle} label="Abrir WhatsApp" href={`https://wa.me/${item.phone}`} />
        {item.status !== AUTH_STATUS.pending && <IconButton label="Más opciones" onClick={() => open({ hoja: 'opciones' })} />}
      </>
    ),
    content: (
      <>
        <OrderData item={item} />
        {next && (
          <button
            type="button"
            onClick={() => swap({ ver: next.id })}
            className="ml-auto mt-2 flex min-h-12 items-center gap-1 text-[15px] font-semibold text-[var(--accent)]"
          >
            Siguiente: {next.patientName} <ChevronRight size={19} />
          </button>
        )}
        <MobileFooter stack>
          <Button variant="outline" onClick={() => onCopy(item)}>
            <Copy size={18} /> Copiar todo
          </Button>
          {item.status === AUTH_STATUS.pending && (
            <Button disabled={busy} onClick={() => act(AUTH_STATUS.loaded, 'Marcada como cargada')}>
              <Upload size={18} /> Ya la cargué
            </Button>
          )}
          {item.status === AUTH_STATUS.loaded && (
            <Button disabled={busy} onClick={() => act(AUTH_STATUS.done, 'Marcada como autorizada')}>
              <ClipboardCheck size={18} /> Autorizada
            </Button>
          )}
          {item.status === AUTH_STATUS.done && (
            <Button onClick={notify}>
              <Send size={18} /> Avisar al paciente
            </Button>
          )}
        </MobileFooter>
      </>
    ),
  }

  const visible = listed.filter((i) => i.status === tab)

  return (
    <LabLayout title="Autorizaciones" mobileTitle="Órdenes" headerActions={help} mobileDetail={detail}>
      {loading ? (
        <PageLoader />
      ) : error !== '' && items.length === 0 ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <>
          <Tabs options={tabs.map((t) => ({ ...t, count: counts[t.id] }))} value={tab} onChange={setTab} />
          {visible.length === 0 ? (
            <Empty>{EMPTY_TEXT[tab]}</Empty>
          ) : (
            visible.map((i) => (
              <Row
                key={i.id}
                title={i.patientName}
                subtitle={i.obraSocial || 'Sin obra social'}
                right={timeAgo(i.waitingSince)}
                onClick={() => open({ ver: i.id })}
              />
            ))
          )}
          {tab === AUTH_STATUS.loaded && waitingTokens > 0 && (
            <Row
              icon={KeyRound}
              title={waitingTokens === 1 ? '1 espera el token' : `${waitingTokens} esperan el token`}
              to="/dashboard/tokens"
            />
          )}
        </>
      )}

      <Modal open={item !== null && params.get('hoja') === 'opciones'} onClose={close} title={item?.patientName ?? ''}>
        {item?.status === AUTH_STATUS.loaded && (
          <>
            <Row icon={Send} title="Avisar al paciente" chevron={false} onClick={notify} />
            <Row icon={KeyRound} title="Necesita token" chevron={false} disabled={busy} onClick={() => act(AUTH_STATUS.loaded, 'Pasó a "Tokens"', { esperandoToken: true })} />
            <Row icon={Undo2} title="Volver a por cargar" chevron={false} disabled={busy} onClick={() => act(AUTH_STATUS.pending, 'Volvió a "Por cargar"')} />
          </>
        )}
        {item?.status === AUTH_STATUS.done && (
          <Row icon={Undo2} title="Reabrir" chevron={false} disabled={busy} onClick={() => act(AUTH_STATUS.loaded, 'Volvió a "Cargadas"')} />
        )}
      </Modal>
      {children}
    </LabLayout>
  )
}
