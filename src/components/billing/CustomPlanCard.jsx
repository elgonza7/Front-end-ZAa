import { Check, Mail } from 'lucide-react'
import Card from '../ui/Card.jsx'
import { CUSTOM_PLAN, customPlanMailto } from '../../lib/pricing.js'

// Cuarto plan (dic 2026, decisión del dueño): laboratorios grandes, de más
// de ~150 pacientes por día que escriben. No se contrata solo: se arma con
// nosotros según el volumen, para que el costo de la IA no supere el precio.
export default function CustomPlanCard({ className = '', compact = false }) {
  return (
    <Card className={`flex flex-col gap-4 border-dashed ${compact ? 'p-4' : 'p-7'} ${className}`}>
      <h3 className={`${compact ? 'text-sm' : 'text-lg'} font-semibold text-[var(--text-strong)]`}>{CUSTOM_PLAN.name}</h3>
      <p>
        <span className={`${compact ? 'text-lg' : 'text-3xl'} font-extrabold text-[var(--text-strong)]`}>Consultanos</span>
      </p>
      <ul className="flex-1 space-y-2 text-sm text-[var(--text)]">
        <li className="flex items-start gap-2">
          <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          Más de {CUSTOM_PLAN.fromPatientsPerDay} pacientes por día
        </li>
        <li className="flex items-start gap-2">
          <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          Cupo y precio según tu volumen real
        </li>
        <li className="flex items-start gap-2">
          <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          Todo lo del plan Premium
        </li>
      </ul>
      <a
        href={customPlanMailto()}
        className="press inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--text-strong)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        <Mail size={16} /> Hablar con nosotros
      </a>
    </Card>
  )
}
