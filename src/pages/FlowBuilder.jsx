import { useEffect, useRef, useState } from 'react'
import { Save, Info, AlertTriangle } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import { useToast } from '../lib/toastContext.js'
import Button from '../components/ui/Button.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import FlowMap from '../components/flow/FlowMap.jsx'
import FlowNodePanel from '../components/flow/FlowNodePanel.jsx'
import { getNodeAtPath, getOptionLabelAtPath, updateNodeAtPath, renameOptionAtPath, deleteOptionAtPath } from '../components/flow/flowTree.js'
import { getFlow, saveFlow } from '../api/flowService.js'
import { getLabProfile } from '../api/labService.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import MobileFlow from '../components/mobile/MobileFlow.jsx'

export function FlowTutorial() {
  return (
    <>
      <p>
        Esto es el <strong>árbol de conversación</strong> de tu asistente, como un mapa: cada caja
        es un mensaje que el bot puede enviar, y las líneas conectan cada botón con la respuesta
        que dispara.
      </p>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          <strong>Pasá el mouse</strong> sobre una caja para ver un preview del mensaje sin
          abrirla.
        </li>
        <li>
          <strong>Hacé click</strong> en una caja para verla en un panel de solo lectura — tocá
          "Editar" (arriba a la derecha) recién ahí para poder modificarla. Desde ahí también podés
          pasar a pantalla completa, y volver con "← Volver".
        </li>
        <li>
          <strong>Ramas:</strong> cada botón ("Sacar turno", "Autorización de estudios"...) tiene su
          propio mensaje de respuesta, y podés seguir agregando sub-ramas con "Agregar rama" para
          armar sub-menús.
        </li>
        <li>
          <strong>Ramas celestes con ícono de enlace</strong> (como "Ver todas las obras sociales")
          no son parte de la conversación: te llevan a otra pantalla del panel donde se configura
          eso — el asistente igual usa esa información al responder, aunque no la veas dibujada acá.
        </li>
        <li>
          <strong>Ya viene precargado</strong> con las indicaciones típicas de un laboratorio de
          análisis clínicos. Revisalo, editá lo que no coincida con tu forma de trabajar, y borrá
          (ícono de tacho) las ramas que no uses.
        </li>
        <li>
          <strong>Imagen adjunta:</strong> es opcional. Si la agregás, se adapta automáticamente al
          espacio disponible sin deformarse, sin importar el tamaño original.
        </li>
        <li>
          <strong>Mejorar con IA:</strong> corrige ortografía y prolija la redacción del mensaje sin
          cambiar su significado (tocá el ícono "i" al lado del botón para más detalle).
        </li>
        <li>
          <strong>"Hablar con un humano":</strong> es una rama especial (no tiene mensaje propio,
          se ve en el mapa con ícono de auricular). Cuando un paciente la elige, el bot deja de
          responderle automáticamente y la conversación aparece en "Atención humana" para que
          alguien del laboratorio la tome.
        </li>
      </ol>
      <p>
        Los cambios se <strong>guardan solos</strong> un rato y medio después de la última edición
        — no hace falta acordarse de tocar "Guardar flujo", aunque también podés hacerlo para
        confirmar al toque.
      </p>
    </>
  )
}

// Cuánto esperar sin más cambios antes de guardar solo — ni tan corto que
// dispare una request por cada tecla, ni tan largo que se sienta que "no
// guardó". Se resetea con cada cambio nuevo (debounce), no dispara una vez
// por cambio.
const AUTOSAVE_DELAY_MS = 1500

export default function FlowBuilder() {
  const [tree, setTree] = useState(null)
  const [allowHandoff, setAllowHandoff] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [autoSaving, setAutoSaving] = useState(false)
  const [savedAt, setSavedAt] = useState(null)
  const [selectedPath, setSelectedPath] = useState(null)
  const [loadError, setLoadError] = useState('')
  const toast = useToast()
  const isMobile = useIsMobile()

  // Arranca en true para no disparar un guardado apenas termina de cargar el
  // flujo inicial (ese setTree no es una edición del usuario) — se consume
  // una sola vez, en el primer cambio de "tree" que ya no sea null.
  const skipNextAutosave = useRef(true)

  // Varias pestañas/computadoras con el flujo abierto: versionRef es la
  // versión que esta pantalla cargó; si otra la cambió, el guardado da 409 y
  // se muestra el aviso en vez de pisar el árbol entero.
  const versionRef = useRef(null)
  const [conflict, setConflict] = useState(false)
  // Cambios que todavía no llegaron al servidor (para guardarlos al salir).
  const dirtyRef = useRef(false)
  const treeRef = useRef(null)
  const conflictRef = useRef(false)
  useEffect(() => {
    conflictRef.current = conflict
  }, [conflict])

  function fetchFlow() {
    Promise.all([getFlow(), getLabProfile()])
      .then(([flow, profile]) => {
        skipNextAutosave.current = true
        dirtyRef.current = false
        versionRef.current = flow.version
        setTree(flow.tree)
        setConflict(false)
        setAllowHandoff(profile.handlesHumanHandoff)
      })
      .catch((err) => setLoadError(err.message || 'Revisá tu conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }

  useEffect(fetchFlow, [])

  function retryFlow() {
    setLoading(true)
    setLoadError('')
    fetchFlow()
  }

  // Guardado automático: para que un cambio nunca se pierda por olvidarse de
  // tocar "Guardar flujo" (algo que pasaba seguido) — no reemplaza el botón,
  // que sigue sirviendo para confirmar al toque antes de salir.
  useEffect(() => {
    treeRef.current = tree
    if (!tree) return
    if (skipNextAutosave.current) {
      skipNextAutosave.current = false
      return
    }
    dirtyRef.current = true
    if (conflict) return

    const timeoutId = setTimeout(async () => {
      setAutoSaving(true)
      try {
        // No se pisa "tree" con la respuesta acá: el árbol local ya es la
        // fuente de verdad mientras se edita, y reasignarlo dispararía este
        // mismo efecto de nuevo con una referencia nueva (loop infinito).
        const saved = await saveFlow(tree, versionRef.current)
        versionRef.current = saved.version
        if (treeRef.current === tree) dirtyRef.current = false
        setSavedAt(new Date())
      } catch (err) {
        if (err.status === 409) setConflict(true)
        else toast.error(err.message || 'No se pudo guardar el último cambio automáticamente. Probá con "Guardar flujo".')
      } finally {
        setAutoSaving(false)
      }
    }, AUTOSAVE_DELAY_MS)

    return () => clearTimeout(timeoutId)
  }, [tree, toast, conflict])

  // Antes, un cambio hecho menos de 1,5 s antes de irse a otra pantalla (o de
  // cerrar la pestaña) no se guardaba nunca.
  useEffect(() => {
    function flush() {
      if (!dirtyRef.current || conflictRef.current || !treeRef.current) return
      dirtyRef.current = false
      saveFlow(treeRef.current, versionRef.current, { keepalive: true }).catch(() => {})
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  async function handleSave(force = false) {
    setSaving(true)
    try {
      const saved = await saveFlow(tree, force ? null : versionRef.current)
      versionRef.current = saved.version
      dirtyRef.current = false
      setConflict(false)
      // Ya se guardó recién — que el efecto de autosave no dispare otro guardado
      // redundante solo porque "tree" cambió de referencia al reasignarlo.
      skipNextAutosave.current = true
      setTree(saved.tree)
      setSavedAt(new Date())
      toast.success('Flujo guardado')
    } catch (err) {
      if (err.status === 409) setConflict(true)
      else toast.error(err.message || 'No se pudo guardar el flujo. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  function reloadLatest() {
    setLoading(true)
    fetchFlow()
  }

  function handleChangeSelectedNode(patchedNode) {
    setTree((prev) => updateNodeAtPath(prev, selectedPath, () => patchedNode))
  }

  function handleRenameSelected(newLabel) {
    setTree((prev) => renameOptionAtPath(prev, selectedPath, newLabel))
  }

  function handleDeleteSelected() {
    setTree((prev) => deleteOptionAtPath(prev, selectedPath))
    setSelectedPath(null)
  }

  if (loadError !== '') {
    return (
      <LabLayout title="Flujo de conversación" mobileTitle="Flujo">
        <ErrorState message={loadError} onRetry={retryFlow} />
      </LabLayout>
    )
  }

  if (loading || !tree) {
    return (
      <LabLayout title="Flujo de conversación" mobileTitle="Flujo" userLabel="Cargando…">
        <PageLoader label="Cargando flujo…" />
      </LabLayout>
    )
  }

  const conflictCard = conflict && (
    <Card className="max-lg:mt-4 flex flex-col gap-3 border-amber-500/50 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-sm text-[var(--text-strong)]">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
        El flujo se cambió desde otra pestaña o computadora. Tus últimos cambios de acá todavía
        no se guardaron.
      </p>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button className="px-3 py-2 text-xs" onClick={reloadLatest}>
          Cargar la versión nueva
        </Button>
        <Button variant="outline" className="px-3 py-2 text-xs" disabled={saving} onClick={() => handleSave(true)}>
          Guardar la mía igual
        </Button>
      </div>
    </Card>
  )
  const help = (
    <HelpButton title="Cómo funciona el flujo de conversación">
      <FlowTutorial />
    </HelpButton>
  )

  if (isMobile) {
    return (
      <MobileFlow
        help={help}
        tree={tree}
        allowHandoff={allowHandoff}
        conflictCard={conflictCard}
        saveLabel={saving || autoSaving ? 'Guardando…' : savedAt ? 'Guardado' : 'Se guarda solo'}
        saving={saving}
        onSave={() => handleSave()}
        onChangeNode={(path, node) => setTree((prev) => updateNodeAtPath(prev, path, () => node))}
        onRename={(path, name) => setTree((prev) => renameOptionAtPath(prev, path, name))}
        onDelete={(path) => setTree((prev) => deleteOptionAtPath(prev, path))}
      />
    )
  }

  return (
    <LabLayout
      title="Flujo de conversación"
      subtitle="Armá el árbol de respuestas del bot: cada rama es una opción que el paciente puede elegir"
      headerActions={help}
    >
      <div className="space-y-5">
        <Card className="flex items-start gap-3 p-4">
          <Info size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
          <p className="text-xs text-[var(--muted)]">
            Tocá una caja para editarla (en la computadora, pasando el mouse por encima ves un
            preview del mensaje). En el celular, deslizá el mapa con el dedo para recorrerlo. Podés anidar tantos niveles como necesites (por ejemplo Obras Sociales →
            Obra Social Provincia → instrucciones puntuales). La rama especial "Hablar con un
            humano" (ícono de auricular) pausa las respuestas automáticas de esa conversación y la
            suma a la bandeja de Atención humana.
          </p>
        </Card>

        {conflictCard}

        <FlowMap tree={tree} selectedPath={selectedPath} onSelect={setSelectedPath} />

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => handleSave()} disabled={saving} className="px-4 py-2.5 text-sm">
            <Save size={16} />
            {saving ? 'Guardando…' : 'Guardar flujo'}
          </Button>
          {autoSaving && !saving && (
            <span className="text-xs text-[var(--muted)]">Guardando automáticamente…</span>
          )}
          {savedAt && !saving && !autoSaving && (
            <span className="text-xs text-[var(--muted)]">Guardado a las {savedAt.toLocaleTimeString()}</span>
          )}
        </div>
      </div>

      {selectedPath && (
        <FlowNodePanel
          node={getNodeAtPath(tree, selectedPath)}
          label={selectedPath.length === 0 ? 'Mensaje de bienvenida' : getOptionLabelAtPath(tree, selectedPath)}
          allowHandoff={allowHandoff}
          onChange={handleChangeSelectedNode}
          onOpenChild={(optionId) => setSelectedPath([...selectedPath, optionId])}
          onClose={() => setSelectedPath(null)}
          currentLabel={selectedPath.length === 0 ? undefined : getOptionLabelAtPath(tree, selectedPath)}
          onRenameSelf={selectedPath.length === 0 ? undefined : handleRenameSelected}
          onDeleteSelf={selectedPath.length === 0 ? undefined : handleDeleteSelected}
        />
      )}
    </LabLayout>
  )
}
