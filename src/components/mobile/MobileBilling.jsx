import { ArrowLeftRight, ExternalLink, Layers, Receipt } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import Switch from '../ui/Switch.jsx'
import CustomPlanCard from '../billing/CustomPlanCard.jsx'
import { DataRow, Empty, Row } from './ui.jsx'
import { PLAN_PRICING, patientsLabel } from '../../lib/pricing.js'
import { useScreenParams } from '../../lib/useScreenParams.js'

const TITLES = { planes: 'Planes', transferencia: 'Transferencia', historial: 'Pagos' }

// 2026-09-15 → 15/09/2026
function shortDate(value) {
  return value?.replace(/^(\d{4})-(\d{2})-(\d{2}).*$/, '$3/$2/$1')
}

export default function MobileBilling({
  help, billing, destination, status, finalAmount, statusLabels, onCheckout, checkingOut,
  onToggleAutoRenew, updatingAutoRenew, onPickPlan, changingPlan, planError, transfer, children,
}) {
  const { params, open, close } = useScreenParams()
  const section = params.get('seccion')

  const content = {
    planes: (
      <>
        {planError && <p className="pt-4 text-sm text-red-500" role="alert">{planError}</p>}
        {Object.entries(PLAN_PRICING).map(([name, plan]) => (
          <div key={name} className="flex min-h-[76px] items-center gap-3 border-b border-[var(--border)]/70 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold text-[var(--text-strong)]">{name} · US${plan.priceUSD}</p>
              <p className="text-sm text-[var(--muted)]">{patientsLabel(plan)}</p>
            </div>
            {name === billing.plan ? (
              <Badge variant="gold">Tu plan</Badge>
            ) : (
              <Button variant="outline" className="min-h-11" disabled={changingPlan !== null} onClick={() => onPickPlan(name)}>
                Cambiar
              </Button>
            )}
          </div>
        ))}
        <CustomPlanCard compact className="mt-5" />
        <p className="mt-5 text-sm text-[var(--muted)]">
          Nunca se cobra excedente. ¿Tenés más de un laboratorio? Hay descuento:{' '}
          {destination.multiLabDiscount.map((t) => `${t.tier}, ${t.discountPct}%`).join(' · ')}.
        </p>
      </>
    ),
    transferencia: transfer,
    historial: (
      <>
        <DataRow
          label="Habilitación (pago único)"
          value={billing.setupFeeStatus === 'PAID' ? `Pagada · ${shortDate(billing.setupFeePaidAt)}` : 'Pendiente'}
        />
        {billing.history.map((invoice) => (
          <Row
            key={invoice.id}
            title={invoice.period}
            subtitle={[statusLabels[invoice.status]?.text ?? invoice.status, shortDate(invoice.paidAt)].filter(Boolean).join(' · ')}
            right={`US$${invoice.amountUSD}`}
          />
        ))}
        {billing.history.length === 0 && <Empty>Todavía no hay pagos.</Empty>}
      </>
    ),
  }

  return (
    <LabLayout
      title="Facturación"
      headerActions={help}
      mobileDetail={content[section] && { key: section, title: TITLES[section], onBack: close, content: content[section] }}
    >
      <div className="flex items-center justify-between gap-3 pt-5">
        <p className="text-base text-[var(--muted)]">Plan {billing.plan}</p>
        <Badge variant={status.variant}>{status.text}</Badge>
      </div>
      <p className="mt-1 text-4xl font-bold text-[var(--text-strong)]">
        US${finalAmount}<span className="text-base font-normal text-[var(--muted)]"> por mes</span>
      </p>
      {billing.discountPct > 0 && (
        <p className="mt-1 text-sm text-[var(--accent)]">{billing.discountPct}% de descuento sobre US${billing.basePriceUSD}</p>
      )}
      <p className="mt-1 text-sm text-[var(--muted)]">Vence el {shortDate(billing.nextDueDate)}</p>
      <Button onClick={onCheckout} disabled={checkingOut} className="mb-4 mt-5 min-h-12 w-full text-base">
        <ExternalLink size={18} /> {checkingOut ? 'Abriendo…' : 'Pagar con Mercado Pago'}
      </Button>

      <Row
        title="Cobro automático"
        subtitle={
          billing.autoRenew
            ? `Cancelá antes del ${shortDate(billing.renewalCutoffDate)}`
            : billing.cancelAtPeriodEnd
              ? `Cancelado. Sigue hasta el ${shortDate(billing.nextDueDate)}`
              : 'Apagado'
        }
        trailing={
          <Switch checked={billing.autoRenew} disabled={updatingAutoRenew} onChange={onToggleAutoRenew} label="Cobro automático" />
        }
      />
      {billing.setupFeeStatus !== 'PAID' && <DataRow label="Habilitación (pago único)" value="Pendiente" />}
      <Row icon={Layers} title="Cambiar de plan" onClick={() => open({ seccion: 'planes' })} />
      <Row
        icon={ArrowLeftRight}
        title="Pagar por transferencia"
        right={billing.pendingTransfer && 'En revisión'}
        onClick={() => open({ seccion: 'transferencia' })}
      />
      <Row icon={Receipt} title="Historial de pagos" onClick={() => open({ seccion: 'historial' })} />
      {children}
    </LabLayout>
  )
}
