import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import DashboardLayout from './DashboardLayout.jsx'
import TokenAlerts from '../authorizations/TokenAlerts.jsx'
import QuotaBanner from '../billing/QuotaBanner.jsx'
import { LAB_NAV_ITEMS, LAB_EXTRA_ROUTES_MIN_ROLE } from '../../config/nav.js'
import { getHandoffQueue } from '../../api/handoffService.js'
import { getAuthorizations, AUTH_STATUS } from '../../api/authorizationsService.js'
import { getLabProfile } from '../../api/labService.js'
import { getAuthLabId, getLabRole, setLabRole } from '../../api/client.js'
import { hasLabRole } from '../../lib/labRoles.js'
import { useVisiblePolling } from '../../lib/useVisiblePolling.js'

// Cada cuánto se vuelve a pedir la cola de atención humana. 45 s: un paciente
// que pidió hablar con una persona no espera minutos sin que nadie se entere,
// y no se castiga a la API (solo corre con la pestaña visible).
const HANDOFF_POLL_MS = 45_000
const BASE_TITLE = 'ZeroAutoapp'
const LOADING_LABELS = new Set(['Cargando…', 'Error'])

// Nombre del laboratorio por sesión (labId): se pide una sola vez y se
// reusa en todas las pantallas. Antes, mientras cada pantalla cargaba, el
// encabezado mostraba el id interno (un código largo) en vez del nombre.
const labNameCache = new Map()

function loadLabName(labId) {
  if (!labNameCache.has(labId)) {
    labNameCache.set(
      labId,
      getLabProfile()
        .then((profile) => {
          // El rol puede haber cambiado desde el login (el admin lo cambió).
          if (profile.myRole) setLabRole(profile.myRole)
          return profile.businessName || profile.name || null
        })
        .catch(() => {
          labNameCache.delete(labId)
          return null
        }),
    )
  }
  return labNameCache.get(labId)
}

export default function LabLayout({
  title,
  subtitle,
  userLabel,
  headerActions,
  children,
}) {
  const [handoffCount, setHandoffCount] = useState(0)
  const [authorizationCount, setAuthorizationCount] = useState(0)
  const [tokenCount, setTokenCount] = useState(0)
  const [labName, setLabName] = useState(null)
  const [labRole, setLabRoleState] = useState(() => getLabRole())
  const location = useLocation()

  useEffect(() => {
    const labId = getAuthLabId()
    if (!labId) return undefined
    let active = true
    loadLabName(labId).then((name) => {
      if (!active) return
      setLabName(name)
      setLabRoleState(getLabRole())
    })
    return () => {
      active = false
    }
  }, [])

  const headerLabel = labName || (userLabel && !LOADING_LABELS.has(userLabel) ? userLabel : 'Mi laboratorio')

  // Si falla (red caída, API reiniciando) se conserva el último número en
  // vez de romper la pantalla ni mostrar un error por un simple contador.
  const refreshHandoffCount = useCallback(() => {
    getHandoffQueue()
      .then((queue) => setHandoffCount(queue.length))
      .catch(() => {})
    // Autorizaciones "por cargar": mismo aviso (número en el menú y en la pestaña).
    getAuthorizations()
      .then((items) => {
        setAuthorizationCount(items.filter((a) => a.status === AUTH_STATUS.pending).length)
        // Tokens: las que esperan token y el paciente ya lo mandó (hay que terminarlas).
        setTokenCount(items.filter((a) => a.status === AUTH_STATUS.loaded && a.esperandoToken && a.token).length)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    refreshHandoffCount()
  }, [refreshHandoffCount])

  useVisiblePolling(refreshHandoffCount, HANDOFF_POLL_MS)

  // Con la pestaña en segundo plano, "(2) ZeroAutoapp" avisa que hay
  // pacientes esperando sin tener que mirar el panel.
  const pendingTotal = handoffCount + authorizationCount + tokenCount
  useEffect(() => {
    document.title = pendingTotal > 0 ? `(${pendingTotal}) ${title} · ${BASE_TITLE}` : `${title} · ${BASE_TITLE}`
    return () => {
      document.title = BASE_TITLE
    }
  }, [pendingTotal, title])

  const badges = { handoff: handoffCount, authorizations: authorizationCount, tokens: tokenCount }
  const role = labRole || undefined
  const navItems = LAB_NAV_ITEMS.filter((item) => hasLabRole(item.minRole, role)).map((item) =>
    item.badgeKey in badges ? { ...item, badge: badges[item.badgeKey] } : item,
  )

  // Entró por link directo a una sección que su rol no ve: al Panel.
  const routeMinRole =
    LAB_NAV_ITEMS.find((item) => item.to === location.pathname)?.minRole ?? LAB_EXTRA_ROUTES_MIN_ROLE[location.pathname]
  if (routeMinRole && !hasLabRole(routeMinRole, role)) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <DashboardLayout
      navItems={navItems}
      title={title}
      subtitle={subtitle}
      userLabel={headerLabel}
      headerActions={headerActions}
    >
      <QuotaBanner />
      {children}
      <TokenAlerts />
    </DashboardLayout>
  )
}
