import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AlertTriangle, PauseCircle, X } from 'lucide-react'
import { getLabProfile } from '../../api/labService.js'
import { useVisiblePolling } from '../../lib/useVisiblePolling.js'
import { quotaState, nextPlanName, CUSTOM_PLAN } from '../../lib/pricing.js'
import { hasLabRole } from '../../lib/labRoles.js'

// Aviso del cupo mensual del asistente (dic 2026, pedido de un cliente):
// cuando se termina, el asistente se pausa (modo manual) en vez de seguir
// gastando y generar una deuda. Se muestra en todas las pantallas del panel.
// Ojo: acá se habla de "interacciones", no de "tokens", para no confundir con
// los tokens de las obras sociales (pantalla Tokens).
const POLL_MS = 5 * 60_000
const DISMISS_KEY = 'zero_quota_warning_dismissed'

function formatResetDate(iso) {
  if (!iso) return '1° del mes que viene'
  // Se guarda como medianoche de Argentina en UTC: se muestra en hora AR.
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' })
}

// compact: un renglón, para el celular.
export default function QuotaBanner({ compact = false }) {
  const [profile, setProfile] = useState(null)
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1')
  const location = useLocation()

  const refresh = useCallback(() => {
    getLabProfile().then(setProfile).catch(() => {})
  }, [])

  useEffect(refresh, [refresh])
  useVisiblePolling(refresh, POLL_MS)

  const state = quotaState(profile)
  if (state.level === 'ok') return null
  // El aviso de "casi" se puede cerrar; el de "agotado" no.
  if (state.level === 'warning' && dismissed) return null

  const nextName = nextPlanName(profile.planName)
  // Desde Premium, lo siguiente es "A medida": no es instantáneo, se arma con nosotros.
  const customNext = nextName === CUSTOM_PLAN.name
  const next = customNext ? null : nextName
  const onBilling = location.pathname === '/dashboard/facturacion'
  const exhausted = state.level === 'exhausted'

  function dismiss() {
    sessionStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
  }

  if (compact) {
    return (
      <div
        role="status"
        className={`mt-3 flex items-center gap-2 rounded-xl border py-1 pl-3.5 pr-1 text-sm text-[var(--text-strong)] ${
          exhausted ? 'border-red-500/50 bg-red-500/10' : 'border-amber-500/50 bg-amber-500/10'
        }`}
      >
        <p className="min-w-0 flex-1 py-2">
          {exhausted ? (
            <><strong>Asistente en pausa:</strong> se terminó el cupo. Vuelve el {formatResetDate(profile.tokensResetAt)}, sin cobros extra.</>
          ) : (
            <>Usaste el <strong>{state.percent}%</strong> del cupo del mes.</>
          )}
        </p>
        {!onBilling && hasLabRole('ADMIN') && (
          <Link to="/dashboard/facturacion?seccion=planes" className="flex min-h-11 shrink-0 items-center px-2.5 font-semibold text-[var(--accent)]">
            Ver planes
          </Link>
        )}
        {!exhausted && (
          <button type="button" aria-label="Cerrar aviso" onClick={dismiss} className="flex h-11 w-10 shrink-0 items-center justify-center text-[var(--muted)]">
            <X size={18} />
          </button>
        )}
      </div>
    )
  }

  return (
    <div
      role="status"
      className={`toast-in mb-5 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
        exhausted ? 'border-red-500/40 bg-red-500/10' : 'border-amber-500/40 bg-amber-500/10'
      }`}
    >
      <div className="flex items-start gap-3">
        {exhausted ? (
          <PauseCircle size={20} className="mt-0.5 shrink-0 text-red-400" />
        ) : (
          <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-400" />
        )}
        <div className="text-sm text-[var(--text-strong)]">
          {exhausted ? (
            <>
              <p className="font-semibold">Se terminaron las interacciones de tu plan este mes: el asistente está en pausa.</p>
              <p className="mt-1 text-[var(--text)]">
                Los mensajes de tus pacientes siguen llegando a tu WhatsApp y los responde tu equipo, como antes de
                usar el asistente. <strong>No se cobra nada extra.</strong> Vuelve a responder solo el{' '}
                {formatResetDate(profile.tokensResetAt)}
                {next ? <>, o al instante si pasás al plan <strong>{next}</strong> (así el mes que viene no te quedás sin cupo).</> : null}
                {customNext ? <>. Para tu volumen te conviene un plan <strong>a medida</strong>: escribinos desde Facturación.</> : null}
                {!next && !customNext ? '.' : null}
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">Usaste el {state.percent}% de las interacciones de tu plan este mes.</p>
              <p className="mt-1 text-[var(--text)]">
                Si se terminan, el asistente se pausa hasta el {formatResetDate(profile.tokensResetAt)} y tu equipo responde a
                mano (sin cobros extra).{next ? <> Para que no pase, te recomendamos el plan <strong>{next}</strong>.</> : null}
                {customNext ? <> Para tu volumen te conviene un plan <strong>a medida</strong>.</> : null}
              </p>
            </>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {/* Solo Admin entra a Facturación; el resto del equipo ve el aviso igual. */}
        {!onBilling && hasLabRole('ADMIN') && (
          <Link
            to="/dashboard/facturacion"
            className="press inline-flex items-center rounded-xl bg-gradient-to-r from-[var(--accent)] to-[#FCEABB] px-4 py-2 text-xs font-semibold text-black"
          >
            {next ? 'Ver planes' : 'Ir a Facturación'}
          </Link>
        )}
        {!exhausted && (
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={dismiss}
            className="rounded-lg p-1.5 text-[var(--muted)] hover:text-[var(--text-strong)]"
          >
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  )
}
