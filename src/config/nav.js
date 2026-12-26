import {
  LayoutDashboard,
  MessageCircle,
  GitBranch,
  Settings,
  Headset,
  Building2,
  Coins,
  CreditCard,
  LifeBuoy,
  MessagesSquare,
  GraduationCap,
  Stethoscope,
  FlaskConical,
  ClipboardCheck,
  Users,
  KeyRound,
  UserCog,
  Menu,
} from 'lucide-react'

export const LAB_NAV_ITEMS = [
  // Orden (pedido del dueño, dic 2026): primero el trabajo del día
  // (atender, autorizar, tokens), después lo que se configura una vez, y
  // Configuración al final, justo arriba del Centro de Ayuda.
  //
  // minRole: rol mínimo del equipo para ver la sección (lib/labRoles.js).
  // Tiene que coincidir con RequireLabRole de LabEndpoints.cs en el backend.
  { label: 'Panel', to: '/dashboard', icon: LayoutDashboard, minRole: 'RECEPCION' },
  { label: 'Atención humana', to: '/dashboard/conversaciones', icon: Headset, badgeKey: 'handoff', minRole: 'RECEPCION' },
  { label: 'Autorizaciones', to: '/dashboard/autorizaciones', icon: ClipboardCheck, badgeKey: 'authorizations', minRole: 'RECEPCION' },
  { label: 'Tokens', to: '/dashboard/tokens', icon: KeyRound, badgeKey: 'tokens', minRole: 'RECEPCION' },
  { label: 'Pacientes', to: '/dashboard/pacientes', icon: Users, minRole: 'RECEPCION' },
  { label: 'Flujo de conversación', to: '/dashboard/flujo', icon: GitBranch, minRole: 'PROFESIONAL' },
  { label: 'Obras sociales', to: '/dashboard/obras-sociales', icon: Stethoscope, minRole: 'PROFESIONAL' },
  { label: 'Indicaciones analíticas', to: '/dashboard/indicaciones', icon: FlaskConical, minRole: 'PROFESIONAL' },
  { label: 'WhatsApp', to: '/dashboard/whatsapp', icon: MessageCircle, minRole: 'ADMIN' },
  { label: 'Tutoriales', to: '/dashboard/tutoriales', icon: GraduationCap, minRole: 'RECEPCION' },
  { label: 'Facturación', to: '/dashboard/facturacion', icon: CreditCard, minRole: 'ADMIN' },
  { label: 'Equipo', to: '/dashboard/equipo', icon: UserCog, minRole: 'ADMIN' },
  { label: 'Configuración', to: '/dashboard/configuracion', icon: Settings, minRole: 'ADMIN' },
  { label: 'Centro de Ayuda', to: '/dashboard/ayuda', icon: LifeBuoy, minRole: 'RECEPCION' },
]

// Barra de abajo en el celular (dic 2026). `also`: pantallas que se abren desde
// esa sección y la dejan marcada. Todo lo demás se abre desde "Más" (LabMore).
export const MOBILE_TABS = [
  { label: 'Inicio', to: '/dashboard', icon: LayoutDashboard, also: ['/dashboard/historial'] },
  { label: 'Atención', to: '/dashboard/conversaciones', icon: Headset, badgeKey: 'handoff' },
  { label: 'Órdenes', to: '/dashboard/autorizaciones', icon: ClipboardCheck, badgeKey: 'authorizations' },
  { label: 'Tokens', to: '/dashboard/tokens', icon: KeyRound, badgeKey: 'tokens' },
  { label: 'Más', to: '/dashboard/mas', icon: Menu },
]

// Pantallas que no están en el menú pero se abren desde otras.
export const LAB_EXTRA_ROUTES_MIN_ROLE = { '/dashboard/historial': 'RECEPCION' }

export const ADMIN_NAV_ITEMS = [
  { label: 'Resumen', to: '/admin', icon: LayoutDashboard },
  { label: 'Inquilinos', to: '/admin/inquilinos', icon: Building2 },
  { label: 'Métricas', to: '/admin/metricas', icon: Coins },
  { label: 'Soporte', to: '/admin/soporte', icon: MessagesSquare, badgeKey: 'feedback' },
]
