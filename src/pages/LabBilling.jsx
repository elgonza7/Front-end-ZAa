import { useEffect, useState } from 'react'
import { Copy, Check, ExternalLink, Receipt, RefreshCw, Send } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import { useToast } from '../lib/toastContext.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import MobileBilling from '../components/mobile/MobileBilling.jsx'
import CustomPlanCard from '../components/billing/CustomPlanCard.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import Switch from '../components/ui/Switch.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import { PLAN_PRICING, interactionsPerDay, patientsLabel } from '../lib/pricing.js'
import {
  getLabBilling,
  getPlatformBillingDestination,
  startCheckout,
  cancelAutoRenew,
  enableAutoRenew,
  reportManualTransfer,
  changePlan,
} from '../api/billingService.js'

export function BillingTutorial() {
  return (
    <>
      <p>
        El cobro de tu suscripción es <strong>automático por defecto</strong>: todos los meses se
        renueva solo con Mercado Pago, sin que tengas que hacer nada.
      </p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          <strong>Cancelar en cualquier momento:</strong> apagá la renovación automática cuando
          quieras. Si lo hacés antes de la fecha de corte, no se te cobra el próximo período.
        </li>
        <li>
          <strong>Sin corte de servicio a mitad de mes:</strong> aunque canceles, seguís con el
          asistente activo hasta la fecha de vencimiento que ya pagaste.
        </li>
        <li>
          <strong>Transferencia manual:</strong> si preferís pagar por transferencia en vez de
          Mercado Pago, avisalo desde acá con el botón "Ya transferí, avisar" — así queda
          registrado en el sistema y no depende de que alguien vea un mensaje aparte.
        </li>
      </ol>
    </>
  )
}

const STATUS_LABEL = {
  PAID: { text: 'Pagado', variant: 'success' },
  OVERDUE: { text: 'Vencido', variant: 'danger' },
  PENDING: { text: 'Pendiente', variant: 'warning' },
}

const BILLING_TYPE_LABEL = {
  PARTICULAR: '1° laboratorio (particular)',
  SEGUNDO_LAB: '2° laboratorio del mismo dueño',
  TERCER_LAB_O_MAS: '3° laboratorio o más del mismo dueño',
}

function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // navegador sin permiso de portapapeles — el valor sigue visible para copiar a mano
    }
  }

  return (
    <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-xs text-[var(--muted)]">{label}</p>
        <p className="truncate text-sm text-[var(--text-strong)]">{value}</p>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        className="ml-3 flex shrink-0 items-center justify-center text-[var(--muted)] max-lg:-my-2.5 max-lg:-mr-3.5 max-lg:h-14 max-lg:w-12 hover:text-[var(--accent)]"
        aria-label={`Copiar ${label}`}
      >
        {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
      </button>
    </div>
  )
}

export default function LabBilling() {
  const [billing, setBilling] = useState(null)
  const [destination, setDestination] = useState(null)
  const [error, setError] = useState('')
  const [checkingOut, setCheckingOut] = useState(false)
  const [updatingAutoRenew, setUpdatingAutoRenew] = useState(false)
  const [transferReference, setTransferReference] = useState('')
  const [reportingTransfer, setReportingTransfer] = useState(false)
  const [changingPlan, setChangingPlan] = useState(null)
  const [planError, setPlanError] = useState('')
  const [planToConfirm, setPlanToConfirm] = useState(null)
  const toast = useToast()
  const isMobile = useIsMobile()

  useEffect(() => {
    Promise.all([getLabBilling(), getPlatformBillingDestination()])
      .then(([billingData, destinationData]) => {
        setBilling(billingData)
        setDestination(destinationData)
      })
      .catch((err) => setError(err.message || 'No se pudo cargar la facturación.'))
  }, [])

  if (error) {
    return (
      <LabLayout title="Facturación" userLabel="Error">
        <div className="flex h-64 items-center justify-center text-sm text-red-400">{error}</div>
      </LabLayout>
    )
  }

  async function handleCheckout() {
    setCheckingOut(true)
    try {
      const { checkoutUrl } = await startCheckout()
      window.open(checkoutUrl, '_blank', 'noopener,noreferrer')
    } catch (err) {
      toast.error(err.message || 'No se pudo abrir el pago. Intentá de nuevo.')
    } finally {
      setCheckingOut(false)
    }
  }

  async function handleToggleAutoRenew(nextEnabled) {
    setUpdatingAutoRenew(true)
    try {
      const updated = nextEnabled ? await enableAutoRenew() : await cancelAutoRenew()
      setBilling(updated)
      toast.success(nextEnabled ? 'Renovación automática activada' : 'Renovación automática desactivada')
    } catch (err) {
      toast.error(err.message || 'No se pudo cambiar la renovación automática.')
    } finally {
      setUpdatingAutoRenew(false)
    }
  }

  async function handleReportTransfer(event) {
    event.preventDefault()
    if (!transferReference.trim()) return
    setReportingTransfer(true)
    try {
      const updated = await reportManualTransfer(transferReference.trim())
      setBilling(updated)
      setTransferReference('')
      toast.success('Transferencia informada. La revisamos y te avisamos.')
    } catch (err) {
      toast.error(err.message || 'No se pudo informar la transferencia.')
    } finally {
      setReportingTransfer(false)
    }
  }

  async function handleChangePlan() {
    const planName = planToConfirm
    if (!planName || planName === billing.plan) return
    setPlanError('')
    setChangingPlan(planName)
    try {
      const updated = await changePlan(planName)
      setBilling(updated)
      toast.success(`Plan cambiado a ${planName}`)
    } catch (err) {
      setPlanError(err.message || 'No se pudo cambiar de plan.')
    } finally {
      setChangingPlan(null)
      setPlanToConfirm(null)
    }
  }

  if (!billing || !destination) {
    return (
      <LabLayout title="Facturación" userLabel="Cargando…">
        <PageLoader />
      </LabLayout>
    )
  }

  const status = STATUS_LABEL[billing.status] ?? STATUS_LABEL.PENDING
  const finalAmount = Math.round(billing.basePriceUSD * (1 - billing.discountPct / 100))

  const transferBlock = (
    <>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">Transferencia en pesos (ARS)</p>
          <div className="space-y-2">
            <CopyField label="Alias" value={destination.ars.alias} />
            <CopyField label="CVU" value={destination.ars.cvu} />
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-[var(--muted)]">Transferencia en dólares (USD)</p>
          <div className="space-y-2">
            <CopyField label="Alias" value={destination.usd.alias} />
            <CopyField label="CBU" value={destination.usd.cbu} />
          </div>
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--border)] pt-5">
        {billing.pendingTransfer ? (
          <div className="flex items-center justify-between rounded-xl border border-[var(--accent)]/30 bg-[var(--accent)]/5 px-3.5 py-2.5">
            <div>
              <p className="text-sm text-[var(--text-strong)]">Transferencia reportada</p>
              <p className="text-xs text-[var(--muted)]">
                Ref. "{billing.pendingTransfer.reference}" — la vamos a acreditar y actualizar tu
                estado.
              </p>
            </div>
            <Badge variant="warning">Pendiente de verificación</Badge>
          </div>
        ) : (
          <form className="flex flex-col gap-2 sm:flex-row" onSubmit={handleReportTransfer}>
            <input
              type="text"
              value={transferReference}
              onChange={(event) => setTransferReference(event.target.value)}
              placeholder="Número de operación o comprobante"
              className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)]"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={reportingTransfer || !transferReference.trim()}
              className="px-4 py-2.5 text-sm"
            >
              <Send size={15} />
              {reportingTransfer ? 'Enviando…' : 'Ya transferí, avisar'}
            </Button>
          </form>
        )}
        <p className="mt-3 text-xs text-[var(--muted)]">
          Ya no hace falta avisar por otro medio: al transferir, cargá acá el número de operación
          y queda registrado en el sistema para que lo verifiquemos.
        </p>
      </div>
    </>
  )
  const confirmDialog = (
    <ConfirmDialog
      open={planToConfirm !== null}
      onCancel={() => setPlanToConfirm(null)}
      onConfirm={handleChangePlan}
      title={`¿Cambiar al plan ${planToConfirm ?? ''}?`}
      confirmLabel="Cambiar de plan"
      loading={changingPlan !== null}
    >
      <p>El cambio es inmediato y tu próxima factura ya va a reflejar el nuevo precio.</p>
    </ConfirmDialog>
  )
  const help = (
    <HelpButton title="Cómo funciona el cobro de tu suscripción">
      <BillingTutorial />
    </HelpButton>
  )

  if (isMobile) {
    return (
      <MobileBilling
        help={help}
        billing={billing}
        destination={destination}
        status={status}
        finalAmount={finalAmount}
        statusLabels={STATUS_LABEL}
        onCheckout={handleCheckout}
        checkingOut={checkingOut}
        onToggleAutoRenew={handleToggleAutoRenew}
        updatingAutoRenew={updatingAutoRenew}
        onPickPlan={setPlanToConfirm}
        changingPlan={changingPlan}
        planError={planError}
        transfer={transferBlock}
      >
        {confirmDialog}
      </MobileBilling>
    )
  }

  return (
    <LabLayout
      title="Facturación"
      subtitle="Tu suscripción a ZeroAutoapp: plan, vencimiento y forma de pago"
      headerActions={help}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="p-5">
            <p className="text-sm font-semibold text-[var(--text-strong)]">Tu plan</p>
            <p className="mt-2 text-xl font-bold text-[var(--text-strong)]">{billing.plan}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">{BILLING_TYPE_LABEL[billing.billingType]}</p>
            {billing.discountPct > 0 && (
              <Badge variant="gold" className="mt-2">
                {billing.discountPct}% de descuento aplicado
              </Badge>
            )}
          </Card>

          <Card className="p-5">
            <p className="text-sm font-semibold text-[var(--text-strong)]">Monto a pagar</p>
            <p className="mt-2 text-xl font-bold text-[var(--text-strong)]">
              ${finalAmount}
              <span className="text-sm font-normal text-[var(--muted)]"> USD / mes</span>
            </p>
            {billing.discountPct > 0 && (
              <p className="mt-1 text-xs text-[var(--muted)] line-through">${billing.basePriceUSD} USD</p>
            )}
          </Card>

          <Card className="p-5">
            <p className="text-sm font-semibold text-[var(--text-strong)]">Estado</p>
            <div className="mt-2">
              <Badge variant={status.variant}>{status.text}</Badge>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)]">
              Próximo vencimiento: <span className="text-[var(--text-strong)]">{billing.nextDueDate}</span>
            </p>
          </Card>
        </div>

        <Card className="flex items-center justify-between p-4">
          <div>
            <p className="text-sm text-[var(--text-strong)]">Cuota de habilitación (pago único)</p>
            <p className="text-xs text-[var(--muted)]">Activó tu cuenta y tu número de WhatsApp al contratar.</p>
          </div>
          <Badge variant={billing.setupFeeStatus === 'PAID' ? 'success' : 'warning'}>
            {billing.setupFeeStatus === 'PAID' ? `Pagada · ${billing.setupFeePaidAt}` : 'Pendiente'}
          </Badge>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text-strong)]">
                <RefreshCw size={15} className="text-[var(--accent)]" />
                Cobro automático
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {billing.autoRenew
                  ? `Se renueva solo cada mes. Sin compromiso: podés cancelar cuando quieras.`
                  : billing.cancelAtPeriodEnd
                    ? `Cancelado — seguís con el asistente activo hasta ${billing.nextDueDate}, después no se te va a cobrar de nuevo.`
                    : 'La renovación automática está apagada.'}
              </p>
              {billing.autoRenew && (
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Fecha límite para cancelar sin que se cobre el próximo período:{' '}
                  <span className="text-[var(--text-strong)]">{billing.renewalCutoffDate}</span>.
                </p>
              )}
            </div>
            <Switch
              checked={billing.autoRenew}
              disabled={updatingAutoRenew}
              onChange={(checked) => handleToggleAutoRenew(checked)}
              label={billing.autoRenew ? 'Activo' : 'Cancelado'}
            />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-[var(--text-strong)]">Cómo pagar</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Pagá con Mercado Pago (débito automático, recomendado) o por transferencia a las cuentas
            de ZeroAutoapp.
          </p>

          <div className="mt-4">
            <Button onClick={handleCheckout} disabled={checkingOut} className="px-4 py-2.5 text-sm">
              <ExternalLink size={16} />
              {checkingOut ? 'Abriendo…' : 'Pagar con Mercado Pago'}
            </Button>
          </div>

          {transferBlock}
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-[var(--text-strong)]">Planes y precios</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Nunca se cobra excedente: si se terminan las interacciones del mes, el asistente se pausa
            hasta el 1° del mes siguiente y tu equipo responde a mano. Cambiar a un plan más grande lo
            reactiva al instante.
          </p>
          {planError && <p className="mt-2 text-xs text-red-400">{planError}</p>}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(PLAN_PRICING).map(([planName, plan]) => {
              const isCurrent = planName === billing.plan
              return (
                <div
                  key={planName}
                  className={`flex flex-col rounded-xl border px-4 py-4 ${
                    isCurrent ? 'border-[var(--accent)]/40 bg-[var(--accent)]/5' : 'border-[var(--border)] bg-[var(--bg)]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[var(--text-strong)]">{planName}</p>
                  <p className="mt-1 text-lg font-bold text-[var(--text-strong)]">
                    ${plan.priceUSD} <span className="text-xs font-normal text-[var(--muted)]">USD/mes</span>
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[var(--accent-soft)]">
                    {patientsLabel(plan)}
                  </p>
                  <p className="text-xs text-[var(--muted)]">≈ {interactionsPerDay(plan.tokensLimit).toLocaleString()} respuestas por día</p>
                  {isCurrent ? (
                    <Badge variant="gold" className="mt-3 w-fit">
                      Tu plan actual
                    </Badge>
                  ) : (
                    <Button
                      variant="outline"
                      disabled={changingPlan !== null}
                      onClick={() => setPlanToConfirm(planName)}
                      className="mt-3 px-3 py-2 text-xs"
                    >
                      {changingPlan === planName ? 'Cambiando…' : `Cambiar a ${planName}`}
                    </Button>
                  )}
                </div>
              )
            })}
            <CustomPlanCard compact />
          </div>

          <div className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-4">
            <p className="text-xs font-medium text-[var(--muted)]">Descuento por laboratorio adicional del mismo dueño:</p>
            {destination.multiLabDiscount.map((tier) => (
              <p key={tier.tier} className="text-xs text-[var(--text)]">
                {tier.tier}: <span className="text-[var(--accent)]">{tier.discountPct}% off</span>
              </p>
            ))}
            <p className="pt-1 text-xs text-[var(--muted)]">
              ¿Tenés más de un laboratorio? Escribinos para que apliquemos el descuento correspondiente.
            </p>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-[var(--border)] px-6 py-4">
            <Receipt size={16} className="text-[var(--accent)]" />
            <h2 className="text-sm font-semibold text-[var(--text-strong)]">Historial de pagos</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-xs uppercase tracking-wide text-[var(--muted)]">
                  <th className="px-6 py-3 font-medium">Período</th>
                  <th className="px-6 py-3 font-medium">Monto</th>
                  <th className="px-6 py-3 font-medium">Estado</th>
                  <th className="px-6 py-3 font-medium">Fecha de pago</th>
                </tr>
              </thead>
              <tbody>
                {billing.history.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-[var(--border)]/60 last:border-0">
                    <td className="px-6 py-3 text-[var(--text-strong)]">{invoice.period}</td>
                    <td className="px-6 py-3 text-[var(--text)]">${invoice.amountUSD} USD</td>
                    <td className="px-6 py-3">
                      <Badge variant={STATUS_LABEL[invoice.status]?.variant ?? 'neutral'}>
                        {STATUS_LABEL[invoice.status]?.text ?? invoice.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-[var(--text)]">{invoice.paidAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {confirmDialog}
    </LabLayout>
  )
}
