import { useState } from 'react'
import { BarChart3, ClipboardCheck, Headset, History } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Switch from '../ui/Switch.jsx'
import ProgressBar from '../ui/ProgressBar.jsx'
import { CountBadge, Label, Row, Tabs } from './ui.jsx'
import { hasLabRole } from '../../lib/labRoles.js'
import { useScreenParams } from '../../lib/useScreenParams.js'

const METRICS = [
  { id: 'pacientes', label: 'Pacientes' },
  { id: 'mensajes', label: 'Mensajes' },
  { id: 'interacciones', label: 'Interacciones' },
  { id: 'preguntas', label: 'Preguntas' },
]

const METRIC_NOTE = {
  pacientes: 'Personas distintas por día, últimos 7 días',
  mensajes: 'Por hora del día, últimos 30 días',
  interacciones: 'Respuestas del asistente, últimos 7 días',
  preguntas: 'Lo que más preguntan',
}

export default function MobileHome({ help, profile, status, handoffCount, ordersCount, onToggleBot, charts }) {
  const [metric, setMetric] = useState('pacientes')
  const { params, open, close } = useScreenParams()
  const isAdmin = hasLabRole('ADMIN')
  const percent = profile.tokensLimit > 0 ? Math.min(100, Math.round((profile.tokensUsed / profile.tokensLimit) * 100)) : 0

  const detail = params.has('metricas') && {
    key: 'metricas',
    title: 'Métricas',
    onBack: close,
    content: (
      <>
        <Tabs options={METRICS} value={metric} onChange={setMetric} />
        <p className="pt-5 text-sm text-[var(--muted)]">{METRIC_NOTE[metric]}</p>
        <div className="py-4">{charts[metric]}</div>
        <Row icon={History} title="Ver meses pasados" to="/dashboard/historial" />
      </>
    ),
  }

  return (
    <LabLayout title="Inicio" mobileTitle={profile.name} headerActions={help} mobileDetail={detail || undefined}>
      {status && (
        <Row
          icon={status.icon}
          danger={status.level === 'danger'}
          title={status.title}
          subtitle={status.cta?.label}
          to={isAdmin ? status.cta?.to : undefined}
        />
      )}
      <Label>Para hacer</Label>
      <Row
        icon={Headset}
        title="Esperan atención"
        right={handoffCount > 0 ? <CountBadge value={handoffCount} /> : '0'}
        to="/dashboard/conversaciones"
      />
      <Row
        icon={ClipboardCheck}
        title="Órdenes por cargar"
        right={ordersCount > 0 ? <CountBadge value={ordersCount} /> : '0'}
        to="/dashboard/autorizaciones"
      />
      <Label>Asistente</Label>
      <Row
        title="Responde solo"
        right={hasLabRole('PROFESIONAL') ? null : profile.botActive ? 'Prendido' : 'Apagado'}
        trailing={
          hasLabRole('PROFESIONAL') && (
            <Switch checked={profile.botActive} onChange={onToggleBot} label="Activar asistente de WhatsApp" />
          )
        }
      />
      <div className="border-b border-[var(--border)]/70 py-4">
        <div className="mb-2.5 flex justify-between text-base">
          <span className="font-semibold text-[var(--text-strong)]">Cupo del mes</span>
          <span className="text-[var(--muted)]">{percent}%</span>
        </div>
        <ProgressBar value={profile.tokensUsed} max={profile.tokensLimit} />
      </div>
      <Row icon={BarChart3} title="Métricas" onClick={() => open({ metricas: '1' })} />
    </LabLayout>
  )
}
