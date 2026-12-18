import { getLabRole } from '../api/client.js'

// Roles del equipo de un laboratorio (pantalla Equipo, dic 2026). Los valores
// son los del backend (enum LabRole en MAYÚSCULAS). El backend controla cada
// pedido (LabRoleFilter); acá solo se esconde lo que no van a poder usar.
export const LAB_ROLE = { admin: 'ADMIN', profesional: 'PROFESIONAL', recepcion: 'RECEPCION' }

export const LAB_ROLE_INFO = {
  ADMIN: {
    label: 'Admin',
    description: 'Ve y cambia todo: WhatsApp, facturación, configuración y el equipo.',
  },
  PROFESIONAL: {
    label: 'Profesional',
    description: 'Todo menos WhatsApp, facturación, configuración y equipo.',
  },
  RECEPCION: {
    label: 'Recepción',
    description: 'Solo Panel, Atención humana, Autorizaciones, Tokens y Pacientes.',
  },
}

const RANK = { RECEPCION: 0, PROFESIONAL: 1, ADMIN: 2 }

// Sin rol guardado (sesiones de antes de este cambio) = Admin: son las
// cuentas de los dueños. El backend igual corrige si no lo es.
export function currentLabRole() {
  return getLabRole() || LAB_ROLE.admin
}

export function hasLabRole(minimum, role = currentLabRole()) {
  return (RANK[role] ?? RANK.ADMIN) >= (RANK[minimum] ?? RANK.PROFESIONAL)
}
