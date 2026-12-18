import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ArrowRight, CreditCard, Landmark, Calculator, HelpCircle, Smartphone } from 'lucide-react'
import LandingNavbar from '../components/layout/LandingNavbar.jsx'
import Footer from '../components/layout/Footer.jsx'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import { PLAN_PRICING, AVG_TOKENS_PER_INTERACTION_ESTIMATE, INTERACTIONS_PER_PATIENT_ESTIMATE, interactionsPerDay, patientsLabel, teamLabel, CUSTOM_PLAN, customPlanMailto } from '../lib/pricing.js'
import CustomPlanCard from '../components/billing/CustomPlanCard.jsx'

// Estimación para recomendar un plan según cuántos pacientes por día
// escriben por WhatsApp: ~7.500 tokens promedio por conversación completa
// (el bot reenvía el prompt de sistema + historial reciente en cada una de
// las ~5 respuestas típicas de una conversación), contactos/día × 30 días
// × 7.500 tokens, comparado contra el cupo de cada plan. Es una guía, no
// una promesa exacta — el consumo real depende de cuán largas son las
// conversaciones de cada laboratorio.
const TOKENS_PER_CONTACT_ESTIMATE = AVG_TOKENS_PER_INTERACTION_ESTIMATE * INTERACTIONS_PER_PATIENT_ESTIMATE
const CALCULATOR_MAX_CONTACTS = 500

// El plan más chico cuyo cupo diario alcanza para esa cantidad de pacientes.
function recommendPlan(dailyContacts) {
  const needed = dailyContacts * 30 * TOKENS_PER_CONTACT_ESTIMATE
  const fits = Object.entries(PLAN_PRICING).find(([, plan]) => plan.tokensLimit >= needed)
  return fits ? fits[0] : CUSTOM_PLAN.name
}

function PlanCalculator() {
  const [dailyContacts, setDailyContacts] = useState(5)
  const recommended = recommendPlan(dailyContacts)
  const estimatedPerDay = dailyContacts * INTERACTIONS_PER_PATIENT_ESTIMATE
  const isCustom = !PLAN_PRICING[recommended]
  const recommendedPerDay = isCustom ? 0 : interactionsPerDay(PLAN_PRICING[recommended].tokensLimit)

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2">
        <Calculator size={16} className="text-[var(--accent)]" />
        <h2 className="text-base font-bold text-[var(--text-strong)]">¿No sabés qué plan te conviene?</h2>
      </div>
      <p className="mt-2 text-xs text-[var(--muted)]">
        Contanos más o menos cuántos pacientes distintos te escriben por WhatsApp por día y te
        decimos qué plan te alcanza sin quedarte corto.
      </p>

      <div className="mt-5">
        <div className="flex items-center justify-between text-sm text-[var(--text-strong)]">
          <span>Pacientes que te contactan por día</span>
          <span className="font-bold text-[var(--accent)]">
            {dailyContacts}
            {dailyContacts === CALCULATOR_MAX_CONTACTS ? '+' : ''}
          </span>
        </div>
        <input
          type="range"
          min={5}
          step={5}
          max={CALCULATOR_MAX_CONTACTS}
          value={dailyContacts}
          onChange={(event) => setDailyContacts(Number(event.target.value))}
          className="mt-3 w-full accent-[var(--accent)]"
        />
        <div className="mt-1 flex justify-between text-xs text-[var(--muted)]">
          <span>5</span>
          <span>{CALCULATOR_MAX_CONTACTS}+</span>
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent)]/5 p-4">
        <p className="text-xs text-[var(--muted)]">Plan recomendado</p>
        <p className="mt-1 text-lg font-bold text-[var(--text-strong)]">{recommended}</p>
        {isCustom ? (
          <p className="mt-1 text-xs text-[var(--muted)]">
            Con ~{estimatedPerDay.toLocaleString()} interacciones por día te conviene un plan armado a tu
            volumen.{' '}
            <a href={customPlanMailto()} className="font-semibold text-[var(--accent)] hover:underline">
              Escribinos
            </a>
            .
          </p>
        ) : (
          <p className="mt-1 text-xs text-[var(--muted)]">
            Con ~{estimatedPerDay.toLocaleString()} interacciones por día, entra dentro de las
            ~{recommendedPerDay.toLocaleString()} interacciones por día que incluye {recommended}.
          </p>
        )}
      </div>

      <p className="mt-3 text-xs text-[var(--muted)]">
        Es una estimación (varía según cuán largas sean las conversaciones). Si en algún mes se
        termina el cupo, el asistente se pausa hasta el mes siguiente y tu equipo responde a mano:
        nunca hay cobros extra. Te avisamos desde el 80% para que evalúes un plan más grande.
      </p>
    </Card>
  )
}

const PLAN_FEATURES = {
  Básico: [
    '1 número de WhatsApp',
    'Mantenés tu WhatsApp Business de siempre (Coexistence)',
    'Flujo de conversación completo',
    'Corrección de mensajes con IA (motor conversacional + Gemini)',
    'Base de conocimiento (PDF)',
    'Soporte por email',
  ],
  Profesional: [
    'Todo lo del plan Básico',
    'Más pacientes por día',
    'Métricas de preguntas frecuentes',
    'Atención humana con notificación por email',
    'Equipo: hasta 3 usuarios más con roles (recepción, profesional, admin)',
  ],
  Premium: [
    'Todo lo del plan Profesional',
    'Hasta 150 pacientes por día',
    'Equipo: hasta 10 usuarios más con roles',
    'Soporte prioritario',
    'Descuentos por laboratorio adicional del mismo dueño',
  ],
}

function CoexistenceExplainer() {
  const [open, setOpen] = useState(false)

  return (
    <div className="mt-4 border-t border-[var(--border)] pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]"
      >
        <HelpCircle size={13} />
        {open ? 'Ocultar explicación' : '¿Qué es Coexistence?'}
      </button>

      {open && (
        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-strong)]">
            <Smartphone size={12} className="text-[var(--accent)]" /> Así conectamos tu WhatsApp
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Seguís usando tu WhatsApp Business de siempre, en tu celular, con todos tus chats y
            contactos. El asistente de IA responde en paralelo, en el mismo número — no se borra
            ni se pierde nada de lo que ya tenías, ni necesitás un número nuevo.
          </p>
        </div>
      )}
    </div>
  )
}

export default function Pricing() {
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <LandingNavbar />

      <section className="mx-auto max-w-3xl px-6 pb-12 pt-20 text-center">
        <h1 className="text-3xl font-extrabold text-[var(--text-strong)] sm:text-4xl">Planes y precios</h1>
        <p className="mt-4 text-base text-[var(--muted)]">
          Pagás una habilitación única al contratar y después una cuota mensual que depende de
          cuántos tokens de IA consume tu asistente. Esa cuota cubre las dos IA del asistente: el
          motor conversacional que responde a tus pacientes y Gemini, que corrige y prolija los
          mensajes del flujo con el botón "Mejorar con IA".
        </p>
        <p className="mt-3 text-sm text-[var(--muted)]">
          El token es la unidad con la que se mide cuánto "piensa y escribe" la IA — no es lo mismo
          que una conversación: cada charla con un paciente gasta entre 4.000 y 6.000 tokens según
          lo larga que sea, así que el cupo de tu plan alcanza para bastantes más charlas de lo que
          el número parece indicar.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {Object.entries(PLAN_PRICING).map(([planName, plan]) => (
            <Card
              key={planName}
              className={`flex flex-col p-6 ${planName === 'Profesional' ? 'border-[var(--accent)]/50' : ''}`}
            >
              {planName === 'Profesional' && (
                <span className="mb-3 inline-flex w-fit items-center rounded-full bg-gradient-to-r from-[var(--accent)] to-[#FCEABB] px-2.5 py-1 text-xs font-bold text-black">
                  MÁS ELEGIDO
                </span>
              )}
              {planName === 'Básico' && (
                <span className="mb-3 inline-flex w-fit items-center rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--muted)]">
                  Recomendado para laboratorio nuevo
                </span>
              )}
              <h2 className="text-lg font-bold text-[var(--text-strong)]">{planName}</h2>

              <div className="mt-3">
                <p className="text-3xl font-extrabold text-[var(--text-strong)]">
                  ${plan.priceUSD}
                  <span className="text-sm font-normal text-[var(--muted)]"> USD/mes</span>
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  + ${plan.setupFeeUSD} USD de habilitación (pago único, al contratar)
                </p>
              </div>

              <p className="mt-2 text-sm font-bold text-[var(--accent-soft)]">
                {patientsLabel(plan)}
              </p>
              <p className="text-xs text-[var(--muted)]">
                ≈ {interactionsPerDay(plan.tokensLimit).toLocaleString()} respuestas del asistente por día · {teamLabel(plan)}
              </p>

              <ul className="mt-5 flex-1 space-y-2.5">
                {PLAN_FEATURES[planName].map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-[var(--text)]">
                    <Check size={16} className="mt-0.5 shrink-0 text-emerald-400" />
                    {feature}
                  </li>
                ))}
              </ul>

              <CoexistenceExplainer />

              <Button
                as={Link}
                to="/login"
                variant={planName === 'Profesional' ? 'primary' : 'outline'}
                className="mt-6 w-full py-2.5 text-sm"
              >
                Empezar con {planName}
                <ArrowRight size={16} />
              </Button>
            </Card>
          ))}
          <CustomPlanCard />
        </div>
      </section>

      <section className="mx-auto max-w-2xl px-6 pb-16">
        <PlanCalculator />
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-16">
        <Card className="p-6">
          <h2 className="text-base font-bold text-[var(--text-strong)]">¿Cómo funciona el pago?</h2>
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                <Landmark size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-strong)]">1. Habilitación (una sola vez)</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Al contratar, se abona un pago único que activa tu cuenta, tu número de WhatsApp y
                  la carga inicial de tu flujo de conversación.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                <CreditCard size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--text-strong)]">2. Cuota mensual, sin compromiso</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Por defecto el cobro es automático con Mercado Pago: se renueva solo cada mes y
                  podés cancelar cuando quieras desde el panel de Facturación. Si cancelás antes de
                  la fecha de corte, no se te cobra el próximo período — igual seguís con el
                  servicio activo hasta que termine el que ya pagaste. También podés pagar por
                  transferencia (alias/CVU en pesos, alias/CBU en dólares) y avisarlo desde la app.
                </p>
              </div>
            </div>
          </div>
          <p className="mt-5 text-xs text-[var(--muted)]">
            ¿Tenés más de un laboratorio? El 2° laboratorio del mismo dueño tiene 15% de descuento
            y el 3° en adelante, 25% — se gestiona desde el panel de Facturación.
          </p>
          <p className="mt-3 text-xs text-[var(--muted)]">
            ¿Y si se termina el cupo de mi plan? El asistente se pausa hasta el 1° del mes siguiente
            y tu equipo responde a mano desde WhatsApp. Nunca se cobra excedente, así que no se
            puede generar una deuda. Te avisamos en el panel desde el 80%, y pasarte a un plan más
            grande lo reactiva al instante.
          </p>
        </Card>
      </section>

      <Footer />
    </div>
  )
}
