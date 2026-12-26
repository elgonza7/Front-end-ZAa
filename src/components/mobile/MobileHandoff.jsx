import { useState } from 'react'
import { Copy, MessageCircle } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Button from '../ui/Button.jsx'
import PageLoader from '../ui/PageLoader.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import MobileFooter from './MobileFooter.jsx'
import { DataRow, Empty, Row, Tabs, TextBlock } from './ui.jsx'
import { timeAgo } from '../../lib/timeAgo.js'
import { useCloseWhenMissing, useScreenParams } from '../../lib/useScreenParams.js'

export default function MobileHandoff({ help, pending, claimed, labelOf, loading, error, onRetry, busyId, onClaim, onResolve, onCopyDni }) {
  const [tab, setTab] = useState('pending')
  const { params, open, close, closeAll } = useScreenParams()
  const conv = [...pending, ...claimed].find((c) => c.id === params.get('ver')) ?? null
  useCloseWhenMissing(!loading && error === '' && params.has('ver') && !conv, closeAll)
  const isClaimed = conv !== null && claimed.includes(conv)
  const busy = conv !== null && busyId === conv.id
  const list = tab === 'pending' ? pending : claimed

  const detail = conv && {
    key: conv.id,
    title: conv.patientName,
    onBack: close,
    content: (
      <>
        <TextBlock label={`${labelOf(conv)} · ${timeAgo(conv.waitingSince)}`}>{conv.lastMessage}</TextBlock>
        {conv.dni && (
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)]/70 py-3.5">
            <div>
              <p className="text-sm text-[var(--muted)]">DNI</p>
              <p className="select-all text-3xl font-bold tracking-wide tabular-nums text-[var(--text-strong)]">{conv.dni}</p>
            </div>
            <Button variant="outline" className="min-h-12" onClick={() => onCopyDni(conv.dni)}>
              <Copy size={18} /> Copiar
            </Button>
          </div>
        )}
        <DataRow label="Teléfono" value={conv.phone} />
        {isClaimed && conv.claimedAt && <DataRow label="Tomada" value={timeAgo(conv.claimedAt)} />}
        <MobileFooter stack>
          {isClaimed ? (
            <>
              <Button as="a" variant="outline" href={`https://wa.me/${conv.phone}`} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} /> Abrir WhatsApp
              </Button>
              <Button disabled={busy} onClick={async () => (await onResolve(conv)) && closeAll()}>
                {busy ? 'Guardando…' : 'Listo'}
              </Button>
            </>
          ) : (
            <Button disabled={busy} onClick={() => onClaim(conv, true)}>
              <MessageCircle size={18} /> {busy ? 'Tomando…' : 'Tomar y abrir WhatsApp'}
            </Button>
          )}
        </MobileFooter>
      </>
    ),
  }

  return (
    <LabLayout title="Atención humana" mobileTitle="Atención" headerActions={help} mobileDetail={detail}>
      {loading ? (
        <PageLoader />
      ) : error !== '' ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <>
          <Tabs
            options={[
              { id: 'pending', label: 'Esperan', count: pending.length },
              { id: 'claimed', label: 'Tomadas', count: claimed.length },
            ]}
            value={tab}
            onChange={setTab}
          />
          {list.length === 0 && <Empty>{tab === 'pending' ? 'No hay nadie esperando.' : 'No hay conversaciones tomadas.'}</Empty>}
          {list.map((c) => (
            <Row
              key={c.id}
              title={c.patientName}
              subtitle={`${labelOf(c)} · ${timeAgo(c.waitingSince)}`}
              chevron={false}
              onClick={() => open({ ver: c.id })}
              trailing={
                tab === 'pending' ? (
                  <Button className="min-h-11 shrink-0" disabled={busyId === c.id} onClick={() => onClaim(c, true)}>Tomar</Button>
                ) : (
                  <Button variant="outline" className="min-h-11 shrink-0" disabled={busyId === c.id} onClick={() => onResolve(c)}>Listo</Button>
                )
              }
            />
          ))}
        </>
      )}
    </LabLayout>
  )
}
