import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Headset,
  Users,
  CalendarClock,
  ShieldCheck,
  Clock3,
  MessageCircle,
  Smartphone,
  Check,
} from 'lucide-react'
import LandingNavbar from '../components/layout/LandingNavbar.jsx'
import Footer from '../components/layout/Footer.jsx'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import { PLAN_PRICING, patientsLabel, teamLabel } from '../lib/pricing.js'
import CustomPlanCard from '../components/billing/CustomPlanCard.jsx'

// Página pública (dic 2026, actualizada a pedido del dueño). Las capturas de
// public/landing/ son del panel real con datos de prueba: nombres, DNI y
// teléfonos están reemplazados. Si se sacan capturas nuevas, taparlos igual.

const HERO_STATS = [
  { icon: Clock3, value: '24 h', label: 'Responde de día, de noche y los fines de semana' },
  { icon: MessageCircle, value: '1 vez', label: 'Pide cada dato una sola vez, sin preguntas redundantes' },
  { icon: Smartphone, value: 'Mismo número', label: 'El WhatsApp Business de siempre, nada que instalar' },
]

const SHOWCASE = [
  {
    eyebrow: 'Autorizaciones',
    title: 'La orden llega lista para cargar',
    text: 'El asistente le pide al paciente la foto de la orden, nombre, DNI, fecha de nacimiento, mail, teléfono y todo lo que exige su obra social. Tu equipo la ve en "Por cargar", copia los datos con un toque y, al cargarla, el paciente recibe las indicaciones previas para la extracción.',
    image: '/landing/autorizaciones.webp',
    alt: 'Pantalla de autorizaciones con una orden de DAMSU lista para cargar, con los botones Copiar datos y Ya la cargué',
  },
  {
    eyebrow: 'Tokens',
    title: 'Nadie persigue tokens a mano',
    text: 'Si la obra social pide token, la orden pasa sola a la pantalla Tokens. Cuando el paciente lo manda por WhatsApp, el asistente lo anota y te avisa en el panel con una cuenta regresiva para que lo uses antes de que venza.',
    image: '/landing/tokens.webp',
    alt: 'Pantalla de tokens con una orden de OSDE que espera el token del paciente',
  },
  {
    eyebrow: 'Obras sociales e indicaciones',
    title: 'Requisitos e indicaciones completos',
    text: 'Cada obra social con lo que pide para autorizar y lo que hay que traer el día del estudio, y las indicaciones de cada análisis (ayuno, orina, cultivos, hormonas). El asistente las pasa enteras, sin resumir, y vos las editás cuando quieras.',
    image: '/landing/obras-sociales.webp',
    alt: 'Tarjeta de la obra social DAMSU con sus requisitos para autorizar y para el día del estudio',
  },
  {
    eyebrow: 'A tu manera',
    title: 'Vos decidís qué responde',
    text: 'Un flujo de conversación editable (resultados, indicaciones, autorizaciones, pagos, extracción a domicilio) y un texto con tus horarios, feriados y demoras de resultados. El asistente no inventa nada que no esté cargado.',
    image: '/landing/flujo.webp',
    alt: 'Editor del flujo de conversación con las ramas del mensaje de bienvenida',
  },
]

const MORE_FEATURES = [
  {
    icon: Headset,
    title: 'Atención humana',
    description: 'Si un paciente pide hablar con alguien, aparece al instante, el asistente se calla y tu equipo responde desde el celular.',
  },
  {
    icon: Users,
    title: 'Pacientes',
    description: 'Todos los que escribieron, con búsqueda por nombre, DNI o teléfono, filtros y descarga para Excel.',
  },
  {
    icon: CalendarClock,
    title: 'Horarios y feriados',
    description: 'Un solo texto para fines de semana largos, el lunes después del feriado o las demoras de cada estudio.',
  },
  {
    icon: ShieldCheck,
    title: 'Datos cuidados',
    description: 'Conexión oficial aprobada por Meta. Cada laboratorio ve solo a sus pacientes. Encuadrado en la Ley 25.326.',
  },
]


export default function Landing() {
  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <LandingNavbar />

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-20 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-xs font-medium text-[var(--accent-soft)]">
          Para laboratorios de análisis clínicos
        </span>

        <h1 className="mt-6 text-4xl font-extrabold leading-tight text-[var(--text-strong)] sm:text-5xl md:text-6xl">
          El WhatsApp de tu laboratorio,{' '}
          <span className="bg-gradient-to-r from-[var(--accent)] to-[#FCEABB] bg-clip-text text-transparent">
            respondido y ordenado
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-[var(--muted)]">
          Un asistente con inteligencia artificial que contesta a tus pacientes, junta los datos de cada orden y
          le deja a tu equipo solo lo que necesita una persona. El objetivo: hasta un 70% menos de tiempo
          respondiendo mensajes.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button as="a" href="#planes" className="px-6 py-3 text-base">
            Ver planes
            <ArrowRight size={18} />
          </Button>
          <Button as="a" href="#contacto" variant="outline" className="px-6 py-3 text-base">
            Hablar con nosotros
          </Button>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
          {HERO_STATS.map(({ icon: Icon, value, label }) => (
            <Card key={value} className="card-enter flex items-start gap-3 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                <Icon size={18} />
              </span>
              <span>
                <span className="block text-xl font-bold text-[var(--text-strong)]">{value}</span>
                <span className="mt-0.5 block text-sm text-[var(--muted)]">{label}</span>
              </span>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-20 px-6 pb-24">
        {SHOWCASE.map((item, index) => (
          <div
            key={item.title}
            className={`flex flex-col items-center gap-10 lg:flex-row ${index % 2 === 1 ? 'lg:flex-row-reverse' : ''}`}
          >
            <div className="lg:w-5/12">
              <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">{item.eyebrow}</p>
              <h2 className="mt-3 text-3xl font-bold text-[var(--text-strong)]">{item.title}</h2>
              <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">{item.text}</p>
            </div>
            <div className="w-full lg:w-7/12">
              <img
                src={item.image}
                alt={item.alt}
                loading="lazy"
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl"
              />
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-24">
        <h2 className="text-center text-3xl font-bold text-[var(--text-strong)]">Y además</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {MORE_FEATURES.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                <Icon size={20} />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[var(--text-strong)]">{title}</h3>
              <p className="mt-2 text-sm text-[var(--muted)]">{description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="planes" className="mx-auto max-w-6xl scroll-mt-24 px-6 pb-24">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-[var(--text-strong)]">Planes</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--muted)]">
            Precios en dólares, por mes. Se paga una habilitación única al empezar. Nunca hay cobros extra:
            si se termina el cupo del mes, el asistente se pausa y tu equipo responde a mano.
          </p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {Object.entries(PLAN_PRICING).map(([name, plan]) => {
            const featured = name === 'Profesional'
            return (
              <Card
                key={name}
                className={`flex flex-col gap-4 p-7 ${featured ? 'ring-2 ring-[var(--accent)]' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-[var(--text-strong)]">{name}</h3>
                  {featured && (
                    <span className="rounded-full bg-[var(--accent)]/15 px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                      Más elegido
                    </span>
                  )}
                </div>
                <p>
                  <span className="text-4xl font-extrabold text-[var(--text-strong)]">US$ {plan.priceUSD}</span>
                  <span className="text-sm text-[var(--muted)]"> / mes</span>
                </p>
                <ul className="space-y-2 text-sm text-[var(--text)]">
                  <li className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    {patientsLabel(plan)}
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    Autorizaciones, tokens, indicaciones y pacientes
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    {teamLabel(plan)}
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                    Habilitación única de US$ {plan.setupFeeUSD}
                  </li>
                </ul>
              </Card>
            )
          })}
          <CustomPlanCard />
        </div>
        <p className="mt-6 text-center text-sm">
          <Link to="/precios" className="text-[var(--accent)] hover:underline">
            Ver el detalle de cada plan →
          </Link>
        </p>
      </section>

      <section id="contacto" className="mx-auto max-w-4xl scroll-mt-24 px-6 pb-24">
        <Card className="flex flex-col items-center gap-4 p-10 text-center">
          <h2 className="text-2xl font-bold text-[var(--text-strong)]">¿Querés probarlo en tu laboratorio?</h2>
          <p className="max-w-xl text-sm text-[var(--muted)]">
            Escribinos: te ayudamos a conectar tu WhatsApp y a cargar tus obras sociales, indicaciones y horarios.
          </p>
          <Button as="a" href="mailto:contacto@zeroautoapp.com" className="px-6 py-3">
            Escribinos
          </Button>
        </Card>
      </section>

      <Footer />
    </div>
  )
}
