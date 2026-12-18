import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import Logo from '../components/ui/Logo.jsx'
import { getTeamInvitation, acceptTeamInvitation } from '../api/teamService.js'
import { LAB_ROLE_INFO } from '../lib/labRoles.js'

const INPUT_CLASS =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] placeholder:text-[var(--muted)]/60 outline-none focus:border-[var(--accent)]'

// Link de la pantalla Equipo: la persona invitada elige su email y contraseña
// y queda como usuario de ese laboratorio (no crea un laboratorio nuevo).
export default function JoinTeam() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [info, setInfo] = useState(null)
  const [loadError, setLoadError] = useState(token ? '' : 'Este link no es válido. Pedile uno nuevo a quien te invitó.')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!token) return
    getTeamInvitation(token)
      .then(setInfo)
      .catch((err) => setLoadError(err.message || 'No se pudo abrir la invitación.'))
  }, [token])

  async function handleSubmit(event) {
    event.preventDefault()
    if (password !== confirm) {
      setError('Las dos contraseñas no coinciden.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await acceptTeamInvitation(token, email.trim(), password)
      setDone(true)
    } catch (err) {
      setError(err.message || 'No se pudo completar el registro.')
    } finally {
      setSaving(false)
    }
  }

  const roleInfo = info ? LAB_ROLE_INFO[info.rol] : null

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 py-10">
      <Card className="w-full max-w-sm p-8">
        <div className="flex justify-center">
          <Logo size={44} />
        </div>

        {loadError ? (
          <>
            <h1 className="mt-6 text-center text-xl font-bold text-[var(--text-strong)]">Invitación</h1>
            <p className="mt-4 text-center text-sm text-red-400">{loadError}</p>
            <p className="mt-6 text-center text-sm">
              <Link to="/login" className="text-[var(--accent)] hover:underline">Ir a iniciar sesión</Link>
            </p>
          </>
        ) : done ? (
          <>
            <h1 className="mt-6 text-center text-xl font-bold text-[var(--text-strong)]">¡Listo!</h1>
            <p className="mt-3 text-center text-sm text-[var(--muted)] [overflow-wrap:anywhere]">
              Ya sos parte de {info?.labName || 'el laboratorio'}. Entrá con {email.trim()} y la contraseña que elegiste.
            </p>
            <Button as={Link} to="/login" state={{ email: email.trim() }} className="mt-6 w-full">
              Iniciar sesión
            </Button>
          </>
        ) : !info ? (
          <p className="mt-6 text-center text-sm text-[var(--muted)]">Abriendo la invitación…</p>
        ) : (
          <>
            <h1 className="mt-6 text-center text-xl font-bold text-[var(--text-strong)] [overflow-wrap:anywhere]">
              Sumate a {info.labName || 'tu laboratorio'}
            </h1>
            <p className="mt-2 text-center text-sm text-[var(--muted)]">
              Hola {info.nombre}, te invitaron como <span className="font-semibold text-[var(--text-strong)]">{roleInfo?.label ?? info.rol}</span>.
            </p>
            {roleInfo && <p className="mt-1 text-center text-xs text-[var(--muted)]">{roleInfo.description}</p>}

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="join-email" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Tu email</label>
                <input
                  id="join-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nombre@ejemplo.com"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="join-password" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Elegí una contraseña</label>
                <input
                  id="join-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Mínimo 8 caracteres"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="join-confirm" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Repetí la contraseña</label>
                <input
                  id="join-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <p className="text-xs text-[var(--muted)]">
                Si ya usás ZeroAutoapp con ese email (por ejemplo, en otro laboratorio), poné la contraseña de esa cuenta y se suma este laboratorio.
              </p>
              {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
              <Button type="submit" className="w-full" disabled={saving}>
                {saving ? 'Creando tu usuario…' : 'Crear mi usuario'}
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
