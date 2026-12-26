import { ExternalLink, Headset, Pencil, Save } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Button from '../ui/Button.jsx'
import FlowNodePanel from '../flow/FlowNodePanel.jsx'
import { FLOW_LINK_TARGETS, getNodeAtPath, getOptionLabelAtPath } from '../flow/flowTree.js'
import { Label, Row } from './ui.jsx'
import { useScreenParams } from '../../lib/useScreenParams.js'

// El árbol del flujo, un nivel por pantalla (?rama=id,id), en vez del mapa.
export default function MobileFlow({ help, tree, allowHandoff, conflictCard, saveLabel, saving, onSave, onChangeNode, onRename, onDelete }) {
  const { params, open, swap, close, closeAll } = useScreenParams()
  const wanted = params.get('rama')?.split(',') ?? []
  // Una rama borrada (o un link viejo) cae al mensaje de bienvenida.
  const path = getNodeAtPath(tree, wanted) ? wanted : []
  const node = getNodeAtPath(tree, path)
  const isRoot = path.length === 0
  const label = isRoot ? 'Mensaje de bienvenida' : getOptionLabelAtPath(tree, path)

  function renderLevel(current, currentPath) {
    return (
      <>
        {conflictCard}
        <Label>{currentPath.length === 0 ? 'Mensaje de bienvenida' : 'El asistente responde'}</Label>
        <button type="button" onClick={() => open({ editar: '1' })} className="mt-1 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left">
          <span className="line-clamp-6 whitespace-pre-wrap text-base text-[var(--text-strong)]">
            {current.text || 'Todavía no tiene mensaje.'}
          </span>
          <span className="mt-3 flex items-center gap-1.5 text-[15px] font-semibold text-[var(--accent)]">
            <Pencil size={16} /> Editar
          </span>
        </button>
        {current.options.length > 0 && <Label>El paciente elige</Label>}
        {current.options.map((option) => {
          if (option.linkTo) {
            const target = FLOW_LINK_TARGETS[option.linkTo]
            return <Row key={option.id} title={option.label} right={<ExternalLink size={17} />} chevron={false} to={target?.path ?? '/dashboard/configuracion'} />
          }
          if (option.isHandoff || !option.node) {
            return <Row key={option.id} title={option.label} right={<Headset size={18} aria-label="Pasa a atención humana" />} />
          }
          return <Row key={option.id} title={option.label} onClick={() => open({ rama: [...currentPath, option.id].join(',') })} />
        })}
      </>
    )
  }

  return (
    <LabLayout
      title="Flujo de conversación"
      mobileTitle="Flujo"
      headerActions={help}
      mobileDetail={isRoot ? undefined : { key: path.join(','), title: label, onBack: close, content: renderLevel(node, path) }}
    >
      {renderLevel(tree, [])}
      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="text-sm text-[var(--muted)]" aria-live="polite">{saveLabel}</span>
        <Button variant="outline" className="min-h-11" disabled={saving} onClick={onSave}>
          <Save size={16} /> Guardar
        </Button>
      </div>

      {params.has('editar') && (
        <FlowNodePanel
          key={path.join(',')}
          startEditing
          node={node}
          label={label}
          allowHandoff={allowHandoff}
          onChange={(next) => onChangeNode(path, next)}
          onOpenChild={(id) => swap({ editar: null, rama: [...path, id].join(',') })}
          onClose={close}
          currentLabel={isRoot ? undefined : label}
          onRenameSelf={isRoot ? undefined : (name) => onRename(path, name)}
          onDeleteSelf={
            isRoot
              ? undefined
              : () => {
                  onDelete(path)
                  closeAll()
                }
          }
        />
      )}
    </LabLayout>
  )
}
