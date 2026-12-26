import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { LogOut, Moon, Sun } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import { Label, Row } from '../components/mobile/ui.jsx'
import { LAB_NAV_ITEMS } from '../config/nav.js'
import { logout } from '../api/authService.js'
import { hasLabRole } from '../lib/labRoles.js'
import { getTheme, setTheme } from '../lib/theme.js'
import { useIsMobile } from '../lib/useIsMobile.js'

// "Más": en el celular, todo lo que no entra en la barra de abajo.
const GROUPS = [
  { title: null, items: ['/dashboard/pacientes'] },
  { title: 'Asistente', items: ['/dashboard/flujo', '/dashboard/obras-sociales', '/dashboard/indicaciones', '/dashboard/whatsapp'] },
  { title: 'Laboratorio', items: ['/dashboard/facturacion', '/dashboard/equipo', '/dashboard/configuracion'] },
  { title: 'Ayuda', items: ['/dashboard/tutoriales', '/dashboard/ayuda'] },
]

export default function LabMore() {
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const [theme, setThemeState] = useState(getTheme)

  // En la compu está el menú lateral: esta pantalla no hace falta.
  if (!isMobile) return <Navigate to="/dashboard" replace />

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    setThemeState(next)
  }

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <LabLayout title="Más">
      {GROUPS.map(({ title, items }) => {
        const visible = LAB_NAV_ITEMS.filter((item) => items.includes(item.to) && hasLabRole(item.minRole))
        if (visible.length === 0) return null
        return (
          <section key={title ?? 'principal'}>
            {title && <Label>{title}</Label>}
            {visible.map((item) => (
              <Row key={item.to} icon={item.icon} title={item.label} to={item.to} />
            ))}
          </section>
        )
      })}
      <Label>Cuenta</Label>
      <Row
        icon={theme === 'dark' ? Moon : Sun}
        title="Tema"
        right={theme === 'dark' ? 'Negro' : 'Blanco'}
        chevron={false}
        onClick={toggleTheme}
      />
      <Row icon={LogOut} title="Cerrar sesión" chevron={false} onClick={handleLogout} />
    </LabLayout>
  )
}
