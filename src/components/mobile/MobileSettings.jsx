import { CalendarClock, Building2, FileText, SlidersHorizontal, Send } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Button from '../ui/Button.jsx'
import HelpButton from '../ui/HelpButton.jsx'
import MobileFooter from './MobileFooter.jsx'
import { Row } from './ui.jsx'
import { useScreenParams } from '../../lib/useScreenParams.js'

const SECTIONS = [
  { id: 'datos', title: 'Datos y logo', icon: Building2 },
  { id: 'horarios', title: 'Horarios y avisos', icon: CalendarClock },
  { id: 'reglas', title: 'Reglas del asistente', icon: SlidersHorizontal },
  { id: 'resultados', title: 'Entrega de resultados', icon: Send },
  { id: 'documentos', title: 'Documentos', icon: FileText },
]

// `content` y `help` traen, por sección, las mismas tarjetas de la compu y su explicación.
export default function MobileSettings({ content, help, dirty, saving, onSave }) {
  const { params, open, close } = useScreenParams()
  const section = SECTIONS.find((s) => s.id === params.get('seccion'))
  const saveButton = (
    <Button disabled={saving || !dirty} onClick={() => onSave()} className="min-h-11">
      {saving ? 'Guardando…' : 'Guardar'}
    </Button>
  )

  return (
    <LabLayout
      title="Configuración"
      mobileDetail={
        section && {
          key: section.id,
          title: section.title,
          onBack: close,
          actions: help[section.id] && <HelpButton title={section.title}>{help[section.id]}</HelpButton>,
          content: (
            <>
              {content[section.id]}
              {section.id !== 'documentos' && <MobileFooter>{saveButton}</MobileFooter>}
            </>
          ),
        }
      }
    >
      {SECTIONS.map((s) => (
        <Row key={s.id} icon={s.icon} title={s.title} onClick={() => open({ seccion: s.id })} />
      ))}
      {dirty && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-amber-500/50 bg-[var(--surface)] py-2 pl-4 pr-2">
          <span className="text-sm text-[var(--text-strong)]">Tenés cambios sin guardar</span>
          {saveButton}
        </div>
      )}
    </LabLayout>
  )
}
