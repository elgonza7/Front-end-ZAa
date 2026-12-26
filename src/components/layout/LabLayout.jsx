import { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import DashboardLayout from './DashboardLayout.jsx'
import MobileShell from '../mobile/MobileShell.jsx'
import TokenAlerts from '../authorizations/TokenAlerts.jsx'
import QuotaBanner from '../billing/QuotaBanner.jsx'
import { LAB_NAV_ITEMS, LAB_EXTRA_ROUTES_MIN_ROLE } from '../../config/nav.js'
import { getHandoffQueue } from '../../api/handoffService.js'
import { getAuthorizations, AUTH_STATUS } from '../../api/authorizationsService.js'
import { getLabProfile } from '../../api/labService.js'
import { getAuthLabId, getLabRole, setLabRole } from '../../api/client.js'
import { hasLabRole } from '../../lib/labRoles.js'
import { useVisiblePolling } from '../../lib/useVisiblePolling.js'
import { useIsMobile } from '../../lib/useIsMobile.js'
import { onPendingChanged } from '../../lib/pendingEvents.js'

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

// Últimos contadores por laboratorio: cada pantalla vuelve a montar el layout y
// sin esto los números del menú parpadeaban (0 → N) en cada cambio.
let lastCounts = { labId: null, handoff: 0, authorizations: 0, tokens: 0 }

function initialCount(key) {
  return lastCounts.labId === getAuthLabId() ? lastCounts[key] : 0
}

function rememberCounts(patch) {
  const labId = getAuthLabId()
  const base = lastCounts.labId === labId ? lastCounts : { handoff: 0, authorizations: 0, tokens: 0 }
  lastCounts = { ...base, ...patch, labId }
}

// mobileTitle: título corto para el celular. mobileDetail: detalle abierto en el
// celular ({ key, title, actions, onBack, content }); ver MobileShell.
export default function LabLayout({
  title,
  mobileTitle,
  mobileDetail,
  subtitle,
  userLabel,
  headerActions,
  children,
}) {
  const [handoffCount, setHandoffCount] = useState(() => initialCount('handoff'))
  const [authorizationCount, setAuthorizationCount] = useState(() => initialCount('authorizations'))
  const [tokenCount, setTokenCount] = useState(() => initialCount('tokens'))
  const [labName, setLabName] = useState(null)
  const [labRole, setLabRoleState] = useState(() => getLabRole())
  const location = useLocation()
  const isMobile = useIsMobile()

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
      .then((queue) => {
        setHandoffCount(queue.length)
        rememberCounts({ handoff: queue.length })
      })
      .catch(() => {})
    // Autorizaciones "por cargar": mismo aviso (número en el menú y en la pestaña).
    getAuthorizations()
      .then((items) => {
        const authorizations = items.filter((a) => a.status === AUTH_STATUS.pending).length
        setAuthorizationCount(authorizations)
        // Tokens: las que esperan token y el paciente ya lo mandó (hay que terminarlas).
        const tokens = items.filter((a) => a.status === AUTH_STATUS.loaded && a.esperandoToken && a.token).length
        setTokenCount(tokens)
        rememberCounts({ authorizations, tokens })
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    refreshHandoffCount()
  }, [refreshHandoffCount])

  useVisiblePolling(refreshHandoffCount, HANDOFF_POLL_MS)
  useEffect(() => onPendingChanged(refreshHandoffCount), [refreshHandoffCount])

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

  if (isMobile) {
    // En Inicio el aviso de token es la primera tarjeta; en el resto, una franja.
    const isHome = location.pathname === '/dashboard' && !mobileDetail
    return (
      <MobileShell
        title={mobileTitle ?? title}
        actions={headerActions}
        badges={badges}
        detail={mobileDetail}
        alert={isHome ? null : <TokenAlerts variant="strip" />}
      >
        <QuotaBanner compact />
        {isHome && <TokenAlerts variant="card" />}
        {children}
      </MobileShell>
    )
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
