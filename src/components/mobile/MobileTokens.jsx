import { ClipboardCheck, Copy, FileText, MessageCircle, Send, Undo2 } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Button from '../ui/Button.jsx'
import Modal from '../ui/Modal.jsx'
import PageLoader from '../ui/PageLoader.jsx'
import ErrorState from '../ui/ErrorState.jsx'
import MobileFooter from './MobileFooter.jsx'
import { OrderData } from './MobileOrders.jsx'
import { Empty, IconButton, Label, Row } from './ui.jsx'
import { timeAgo } from '../../lib/timeAgo.js'
import { formatClock, tokenRemainingMs } from '../../lib/tokenTimer.js'
import { useCloseWhenMissing, useScreenParams } from '../../lib/useScreenParams.js'

function askAgainLink(item) {
  const text = 'Hola, el token que nos mandaste ya venció. ¿Nos pasás uno nuevo, por favor?'
  return `https://wa.me/${item.phone}?text=${encodeURIComponent(text)}`
}

function TokenCard({ item, now, busy, onOptions, onCopy, onAuthorize }) {
  const remaining = tokenRemainingMs(item, now)
  const expired = remaining !== null && remaining <= 0
  const urgent = expired || (remaining !== null && remaining < 60_000)
  return (
    <article className={`mt-4 rounded-2xl border bg-[var(--surface)] p-4 ${urgent ? 'border-red-500' : 'border-[var(--accent)]'}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-[var(--text-strong)]">{item.patientName}</h2>
          <p className="truncate text-sm text-[var(--muted)]">{item.obraSocial}</p>
        </div>
        {remaining !== null && (
          <span className={`text-2xl font-bold tabular-nums ${urgent ? 'text-red-500' : 'text-[var(--accent)]'}`}>
            {expired ? 'Venció' : formatClock(remaining)}
          </span>
        )}
        <IconButton label={`Opciones de ${item.patientName}`} onClick={onOptions} className="-mr-3 -mt-2" />
      </div>
      <p className="my-3 select-all text-4xl font-bold tracking-wider tabular-nums text-[var(--text-strong)] [overflow-wrap:anywhere]">{item.token}</p>
      <div className="grid grid-cols-2 gap-2.5">
        {expired ? (
          <Button as="a" href={askAgainLink(item)} target="_blank" rel="noopener noreferrer" variant="outline" className="min-h-12">
            <MessageCircle size={18} /> Pedir otro
          </Button>
        ) : (
          <Button variant="outline" className="min-h-12" onClick={() => onCopy(item.token)}>
            <Copy size={18} /> Copiar
          </Button>
        )}
        <Button className="min-h-12" disabled={busy} onClick={onAuthorize}>Autorizada</Button>
      </div>
    </article>
  )
}

export default function MobileTokens({ help, items, now, loading, error, onRetry, busyId, tokens, setToken, onCopy, onAsk, authorize, noToken, children }) {
  const { params, open, swap, close, closeAll } = useScreenParams()
  const received = items.filter((i) => i.token)
  const missing = items.filter((i) => !i.token)
  const item = items.find((i) => i.id === params.get('ver')) ?? null
  const optionsItem = items.find((i) => i.id === params.get('opciones')) ?? null
  useCloseWhenMissing(!loading && error === '' && ((params.has('ver') && !item) || (params.has('opciones') && !optionsItem)), closeAll)
  const busy = item !== null && busyId === item.id

  async function handle(action, target) {
    if (await action(target)) closeAll()
  }

  const detail = item && {
    key: item.id,
    title: item.patientName,
    onBack: close,
    actions: (
      <>
        <IconButton icon={MessageCircle} label="Abrir WhatsApp" href={`https://wa.me/${item.phone}`} />
        <IconButton label="Más opciones" onClick={() => open({ opciones: item.id })} />
      </>
    ),
    content: (
      <>
        <label htmlFor="mobile-token" className="mt-4 block text-sm text-[var(--muted)]">
          {item.token ? 'Corregir token' : 'Token, si te lo pasó por otro lado'}
        </label>
        <input
          id="mobile-token"
          type="text"
          autoComplete="off"
          maxLength={64}
          value={tokens[item.id] ?? item.token ?? ''}
          onChange={(event) => setToken(item.id, event.target.value)}
          className="mb-3 mt-1.5 h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 font-mono text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
        />
        <OrderData item={item} />
        <MobileFooter>
          {!item.token && (
            <Button variant="outline" onClick={() => onAsk(item)}>
              <Send size={18} /> Pedir token
            </Button>
          )}
          <Button disabled={busy} onClick={() => handle(authorize, item)}>
            <ClipboardCheck size={18} /> Autorizada
          </Button>
        </MobileFooter>
      </>
    ),
  }

  return (
    <LabLayout title="Tokens" headerActions={help} mobileDetail={detail}>
      {loading ? (
        <PageLoader />
      ) : error !== '' && items.length === 0 ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : items.length === 0 ? (
        <Empty>No hay órdenes esperando token.</Empty>
      ) : (
        <>
          {received.map((i) => (
            <TokenCard
              key={i.id}
              item={i}
              now={now}
              busy={busyId === i.id}
              onOptions={() => open({ opciones: i.id })}
              onCopy={onCopy}
              onAuthorize={() => authorize(i)}
            />
          ))}
          {missing.length > 0 && <Label>Falta que lo manden</Label>}
          {missing.map((i) => (
            <Row
              key={i.id}
              title={i.patientName}
              subtitle={[i.obraSocial, timeAgo(i.waitingSince)].filter(Boolean).join(' · ')}
              onClick={() => open({ ver: i.id })}
              chevron={false}
              trailing={
                <Button variant="outline" className="min-h-11 shrink-0" onClick={() => onAsk(i)}>Pedir</Button>
              }
            />
          ))}
        </>
      )}

      <Modal open={optionsItem !== null} onClose={close} title={optionsItem?.patientName ?? ''}>
        {optionsItem && (
          <>
            {!item && <Row icon={FileText} title="Ver datos o corregir el token" onClick={() => swap({ opciones: null, ver: optionsItem.id })} />}
            <Row icon={Undo2} title="No necesita token" chevron={false} disabled={busyId === optionsItem.id} onClick={() => handle(noToken, optionsItem)} />
            {!item && <Row icon={MessageCircle} title="Abrir WhatsApp" chevron={false} href={`https://wa.me/${optionsItem.phone}`} />}
          </>
        )}
      </Modal>
      {children}
    </LabLayout>
  )
}
