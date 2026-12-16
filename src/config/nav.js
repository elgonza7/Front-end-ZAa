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
} from 'lucide-react'

export const LAB_NAV_ITEMS = [
  // Orden (pedido del dueño, dic 2026): primero el trabajo del día
  // (atender, autorizar, tokens), después lo que se configura una vez, y
  // Configuración al final, justo arriba del Centro de Ayuda.
  { label: 'Panel', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Atención humana', to: '/dashboard/conversaciones', icon: Headset, badgeKey: 'handoff' },
  { label: 'Autorizaciones', to: '/dashboard/autorizaciones', icon: ClipboardCheck, badgeKey: 'authorizations' },
  { label: 'Tokens', to: '/dashboard/tokens', icon: KeyRound, badgeKey: 'tokens' },
  { label: 'Pacientes', to: '/dashboard/pacientes', icon: Users },
  { label: 'Flujo de conversación', to: '/dashboard/flujo', icon: GitBranch },
  { label: 'Obras sociales', to: '/dashboard/obras-sociales', icon: Stethoscope },
  { label: 'Indicaciones analíticas', to: '/dashboard/indicaciones', icon: FlaskConical },
  { label: 'WhatsApp', to: '/dashboard/whatsapp', icon: MessageCircle },
  { label: 'Tutoriales', to: '/dashboard/tutoriales', icon: GraduationCap },
  { label: 'Facturación', to: '/dashboard/facturacion', icon: CreditCard },
  { label: 'Configuración', to: '/dashboard/configuracion', icon: Settings },
  { label: 'Centro de Ayuda', to: '/dashboard/ayuda', icon: LifeBuoy },
]

export const ADMIN_NAV_ITEMS = [
  { label: 'Resumen', to: '/admin', icon: LayoutDashboard },
  { label: 'Inquilinos', to: '/admin/inquilinos', icon: Building2 },
  { label: 'Métricas', to: '/admin/metricas', icon: Coins },
  { label: 'Soporte', to: '/admin/soporte', icon: MessagesSquare, badgeKey: 'feedback' },
]
