// Única fuente de verdad para precios y cupos de tokens. Tocar solo acá para
// cambiar planes — Pricing.jsx, LabBilling.jsx y mockData.js importan de aquí.
//
// setupFeeUSD: habilitación única (se cobra una sola vez, al contratar).
// priceUSD: cuota mensual recurrente (cubre el uso de las dos IA del
// asistente: el motor conversacional y la corrección de texto "Mejorar con IA").
// tokensLimit: cupo de tokens de IA incluido por mes.
// tokensLimit recalculado en base al consumo real del backend: cada
// respuesta del bot reenvía el prompt de sistema + últimos 12 mensajes de
// historial (ver WhatsAppMessageProcessingService), ~1.500 tokens por
// turno en promedio, y una conversación completa promedia ~5 turnos
// (~7.500 tokens/conversación). Con precio de Gemini 3.6 Flash (~$2.10 por
// millón de tokens, tarifa post-2027) el costo real por conversación es de
// ~1,6 centavos de dólar — el margen sigue siendo amplio con estos cupos.
// Cupos ajustados con la calculadora de rentabilidad (margen ~75-85% sobre
// el costo real de Gemini, cupo lleno, antes de infraestructura) —
// devolvemos el margen extra como más cupo en vez de bajar precios.
//
// Nov 2026: el dueño pidió presentar los planes por interacciones POR DÍA
// (~400 / 800 / 1.600) y sacar el cobro de excedente. Cupo mensual = por día
// × 30 × AVG_TOKENS_PER_INTERACTION_ESTIMATE. Mismos números en
// Zero/src/Zero.Infrastructure/Data/DbSeeder.cs (la fuente real del backend).
//
// Dic 2026 (decisión del dueño, con el cupo ya como tope duro): 40 / 80 / 120
// con cupos de 45M / 90M / 140M (~300 / 600 / 930 respuestas por día). Cuenta
// hecha con el prompt real medido (~5.300 tokens por respuesta) y Gemini 3.5
// Flash-Lite (US$ 0,30 entrada / 2,50 salida por millón ≈ US$ 0,0025 por
// respuesta): con el cupo lleno la IA cuesta ~22 / 44 / 66 USD, ~55% del
// precio, el resto cubre Render, base, Vercel y comisiones. Laboratorios más
// grandes: plan "A medida" (CUSTOM_PLAN), no autoservicio.
// Ajuste del mismo día (pedido del dueño: el Básico tiene que dejar al menos
// US$ 15 y el Profesional ~la mitad, aun con el cupo lleno, después de ~8%
// de comisión de cobro y ~US$ 2 de servidor/base por laboratorio): Básico
// 42M (~280/día, IA ≤ US$ 20), Profesional 66M (~440/día, IA ≤ US$ 31),
// Premium 140M (~930/día, IA ≤ US$ 66, deja ~US$ 42).
//
// 18 dic 2026 (pedido del dueño): 40 / 100 / 150 presentados por PACIENTES por
// día — Básico hasta 20, Profesional 20 a 50, Premium 50 a 150, más de 150 "A
// medida". Cupo = tope de pacientes × 30 días × ~50.000 tokens por paciente
// (~10 respuestas + lectura de una foto; cubre a los que escriben 15 veces):
// 30M / 75M / 225M. Con el cupo lleno la IA cuesta ~14 / 36 / 107 USD.
// teamUsers: personas extra que el laboratorio puede invitar (pantalla Equipo).
export const PLAN_PRICING = {
  Básico: { setupFeeUSD: 25, priceUSD: 40, tokensLimit: 30_000_000, patientsFrom: 0, patientsTo: 20, teamUsers: 0 },
  Profesional: { setupFeeUSD: 35, priceUSD: 100, tokensLimit: 75_000_000, patientsFrom: 20, patientsTo: 50, teamUsers: 3 },
  Premium: { setupFeeUSD: 45, priceUSD: 150, tokensLimit: 225_000_000, patientsFrom: 50, patientsTo: 150, teamUsers: 10 },
}

export function patientsLabel(plan) {
  return plan.patientsFrom > 0
    ? `De ${plan.patientsFrom} a ${plan.patientsTo} pacientes por día`
    : `Hasta ${plan.patientsTo} pacientes por día`
}

export function teamLabel(plan) {
  return plan.teamUsers > 0
    ? `Equipo: hasta ${plan.teamUsers} usuarios más con roles`
    : 'Una cuenta (sin usuarios de equipo)'
}

export const CONTACT_EMAIL = 'zeroautoapp@gmail.com'

export const CUSTOM_PLAN = { name: 'A medida', fromPatientsPerDay: 150 }

export function customPlanMailto() {
  const subject = encodeURIComponent('Plan a medida para mi laboratorio')
  const body = encodeURIComponent('Hola, somos [nombre del laboratorio]. Nos escriben unos [cantidad] pacientes por día por WhatsApp.')
  return `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`
}

// Cuánto gasta en promedio UNA interacción (un mensaje de respuesta del
// asistente a un paciente) — un token no le dice nada a un dueño de
// laboratorio, así que en la UI pública se muestra "≈ N interacciones" como
// número principal y el total de tokens como aclaración entre paréntesis.
// Es una estimación general para marketing; dentro del panel de un
// laboratorio ya conectado se usa su propio promedio real
// (profile.averageTokensPerInteraction) en vez de este número fijo.
export const AVG_TOKENS_PER_INTERACTION_ESTIMATE = 5000

// Dic 2026: ~10 respuestas por paciente (incluye fotos y a los que escriben
// mucho) → ~50.000 tokens por paciente, misma cuenta que los cupos de arriba.
export const INTERACTIONS_PER_PATIENT_ESTIMATE = 10

// Orden de los planes, para recomendar "el siguiente" cuando se queda corto.
export const PLAN_ORDER = Object.keys(PLAN_PRICING)

// Después de Premium se recomienda el plan "A medida".
export function nextPlanName(current) {
  const i = PLAN_ORDER.indexOf(current)
  if (i < 0) return null
  return i < PLAN_ORDER.length - 1 ? PLAN_ORDER[i + 1] : CUSTOM_PLAN.name
}

// Desde dic 2026 el cupo es un tope: al llegar al 100% el asistente se pausa
// (modo manual) hasta el 1° del mes siguiente o hasta subir de plan. Nunca se
// cobra excedente. Aviso previo desde el 80%.
export const QUOTA_WARNING_RATIO = 0.8

export function quotaState(profile) {
  if (!profile || !profile.tokensLimit) return { level: 'ok', percent: 0 }
  const ratio = profile.tokensUsed / profile.tokensLimit
  const percent = Math.min(100, Math.floor(ratio * 100))
  if (ratio >= 1) return { level: 'exhausted', percent }
  if (ratio >= QUOTA_WARNING_RATIO) return { level: 'warning', percent }
  return { level: 'ok', percent }
}

export function interactionsPerDay(tokensLimit, tokensPerInteraction = AVG_TOKENS_PER_INTERACTION_ESTIMATE) {
  return Math.round(tokensLimit / tokensPerInteraction / 30)
}

export function patientsPerDay(tokensLimit, tokensPerInteraction = AVG_TOKENS_PER_INTERACTION_ESTIMATE) {
  return Math.round(interactionsPerDay(tokensLimit, tokensPerInteraction) / INTERACTIONS_PER_PATIENT_ESTIMATE)
}
