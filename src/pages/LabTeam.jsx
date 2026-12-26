import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus, Copy, Trash2, RefreshCw, Link2 } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import Modal from '../components/ui/Modal.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import { useToast } from '../lib/toastContext.js'
import { LAB_ROLE, LAB_ROLE_INFO } from '../lib/labRoles.js'
import {
  getTeam,
  createInvitation,
  renewInvitationLink,
  revokeInvitation,
  updateMemberRole,
  removeMember,
} from '../api/teamService.js'

const ROLE_ORDER = [LAB_ROLE.recepcion, LAB_ROLE.profesional, LAB_ROLE.admin]

const INPUT_CLASS =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] placeholder:text-[var(--muted)]/60 outline-none focus:border-[var(--accent)]'

function formatDate(value) {
  return new Date(value).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

function RoleSelect({ id, value, onChange, disabled }) {
  return (
    <select
      id={id}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)] disabled:opacity-50"
    >
      {ROLE_ORDER.map((role) => (
        <option key={role} value={role}>
          {LAB_ROLE_INFO[role].label}
        </option>
      ))}
    </select>
  )
}

// El link solo se ve una vez (el backend guarda el hash): por eso se muestra
// en un modal con "Copiar" y "Enviar por WhatsApp" apenas se crea.
function LinkModal({ invite, onClose }) {
  const toast = useToast()
  if (!invite) return null
  const message = `Hola ${invite.nombre}, te invito a usar el panel de ZeroAutoapp de nuestro laboratorio. Entrá a este link, elegí tu email y una contraseña: ${invite.link}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(invite.link)
      toast.success('Link copiado.')
    } catch {
      toast.error('No se pudo copiar. Seleccioná el link y copialo a mano.')
    }
  }

  return (
    <Modal open onClose={onClose} title={`Link para ${invite.nombre}`}>
      <p className="text-sm text-[var(--text)]">
        Mandale este link. Al abrirlo elige su email y contraseña y queda como{' '}
        <span className="font-semibold">{LAB_ROLE_INFO[invite.rol]?.label}</span> de tu laboratorio. Vence el{' '}
        {formatDate(invite.expiresAt)} y sirve una sola vez.
      </p>
      <p className="mt-4 select-all rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs text-[var(--text-strong)] [overflow-wrap:anywhere]">
        {invite.link}
      </p>
      <p className="mt-2 text-xs text-[var(--muted)]">
        Por seguridad no lo vamos a volver a mostrar. Si se pierde, generá uno nuevo desde la invitación.
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={copy}>
          <Copy size={16} /> Copiar link
        </Button>
        <Button as="a" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
          Enviar por WhatsApp
        </Button>
      </div>
    </Modal>
  )
}

function InviteModal({ open, onClose, onCreated }) {
  const toast = useToast()
  const [nombre, setNombre] = useState('')
  const [rol, setRol] = useState(LAB_ROLE.recepcion)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    try {
      const created = await createInvitation(nombre.trim(), rol)
      onCreated({ ...created, nombre: nombre.trim(), rol })
      setNombre('')
      setRol(LAB_ROLE.recepcion)
    } catch (err) {
      toast.error(err.message || 'No se pudo crear la invitación.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={saving ? () => {} : onClose} title="Invitar a una persona">
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="team-invite-nombre" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Nombre</label>
          <input
            id="team-invite-nombre"
            required
            maxLength={100}
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            placeholder="Ej: Ana (recepción)"
            className={INPUT_CLASS}
          />
        </div>
        <fieldset>
          <legend className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Qué puede ver</legend>
          <div className="space-y-2">
            {ROLE_ORDER.map((role) => (
              <label
                key={role}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
                  rol === role ? 'border-[var(--accent)] bg-[var(--accent)]/5' : 'border-[var(--border)]'
                }`}
              >
                <input type="radio" name="team-invite-rol" value={role} checked={rol === role} onChange={() => setRol(role)} className="mt-1" />
                <span>
                  <span className="block text-sm font-semibold text-[var(--text-strong)]">{LAB_ROLE_INFO[role].label}</span>
                  <span className="block text-xs text-[var(--muted)]">{LAB_ROLE_INFO[role].description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving || !nombre.trim()}>
            {saving ? 'Creando…' : 'Crear link de invitación'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default function LabTeam() {
  const toast = useToast()
  const [team, setTeam] = useState(null)
  const [error, setError] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [shownLink, setShownLink] = useState(null)
  const [confirm, setConfirm] = useState(null) // { kind: 'member' | 'invite', id, name }
  const [busy, setBusy] = useState(false)

  const fetchTeam = useCallback(() => {
    return getTeam()
      .then((data) => {
        setTeam(data)
        setError('')
      })
      .catch((err) => setError(err.message || 'No se pudo cargar el equipo.'))
  }, [])

  useEffect(() => {
    fetchTeam()
  }, [fetchTeam])

  function retry() {
    setTeam(null)
    setError('')
    fetchTeam()
  }

  async function changeRole(member, rol) {
    try {
      await updateMemberRole(member.usuarioId, rol)
      toast.success(`${member.nombre || member.email} ahora es ${LAB_ROLE_INFO[rol].label}.`)
      fetchTeam()
    } catch (err) {
      toast.error(err.message || 'No se pudo cambiar el rol.')
    }
  }

  async function renewLink(invitation) {
    try {
      const renewed = await renewInvitationLink(invitation.id)
      setShownLink({ ...renewed, nombre: invitation.nombre, rol: invitation.rol })
      fetchTeam()
    } catch (err) {
      toast.error(err.message || 'No se pudo generar el link.')
    }
  }

  async function confirmRemove() {
    setBusy(true)
    try {
      if (confirm.kind === 'member') await removeMember(confirm.id)
      else await revokeInvitation(confirm.id)
      toast.success(confirm.kind === 'member' ? `${confirm.name} ya no tiene acceso.` : 'Invitación cancelada.')
      setConfirm(null)
      fetchTeam()
    } catch (err) {
      toast.error(err.message || 'No se pudo completar.')
    } finally {
      setBusy(false)
    }
  }

  const planAllows = team && team.limit !== 0
  const unlimited = team && team.limit < 0
  const full = team && !unlimited && team.used >= team.limit

  return (
    <LabLayout title="Equipo" subtitle="Las personas de tu laboratorio que usan el panel">
      {error && !team ? (
        <ErrorState message={error} onRetry={retry} />
      ) : !team ? (
        <PageLoader />
      ) : (
        <div className="space-y-6 max-lg:pt-4">
          {!planAllows ? (
            <Card className="p-6">
              <h2 className="text-base font-bold text-[var(--text-strong)]">Sumá a tu equipo desde el plan Profesional</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Con el plan Profesional (hasta 3 personas) o Premium (hasta 10) cada persona del laboratorio tiene su propio usuario
                y ve solo lo que necesita: por ejemplo, recepción solo ve Atención humana, Autorizaciones, Tokens y Pacientes.
              </p>
              <Button as={Link} to="/dashboard/facturacion" className="mt-4">
                Ver planes
              </Button>
            </Card>
          ) : (
            <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-strong)]">
                  {unlimited ? 'Usuarios sin límite' : `${team.used} de ${team.limit} usuarios de equipo`}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {full
                    ? 'Llegaste al máximo de tu plan. Sacá a alguien o subí de plan para sumar más.'
                    : 'Cada persona entra con su propio email y ve solo lo que le permite su rol.'}
                </p>
              </div>
              <Button onClick={() => setInviteOpen(true)} disabled={full}>
                <UserPlus size={16} /> Invitar persona
              </Button>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="text-base font-bold text-[var(--text-strong)]">Personas con acceso</h2>
            <ul className="mt-4 divide-y divide-[var(--border)]">
              {team.members.map((member) => (
                <li key={member.usuarioId} className="flex flex-wrap items-center gap-3 py-3">
                  <div className={`min-w-0 flex-1 ${member.isMe ? '' : 'max-lg:basis-full'}`}>
                    <p className="text-sm font-semibold text-[var(--text-strong)] [overflow-wrap:anywhere]">
                      {member.nombre || member.email}
                      {member.isMe && <span className="ml-2 text-xs font-normal text-[var(--muted)]">(vos)</span>}
                    </p>
                    {member.nombre && <p className="text-xs text-[var(--muted)] [overflow-wrap:anywhere]">{member.email}</p>}
                  </div>
                  {member.isMe ? (
                    <Badge variant="gold">{LAB_ROLE_INFO[member.rol]?.label}</Badge>
                  ) : (
                    <>
                      <RoleSelect
                        id={`team-role-${member.usuarioId}`}
                        value={member.rol}
                        onChange={(rol) => changeRole(member, rol)}
                      />
                      <Button
                        variant="ghost"
                        aria-label={`Sacar a ${member.nombre || member.email}`}
                        onClick={() => setConfirm({ kind: 'member', id: member.usuarioId, name: member.nombre || member.email })}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          {team.invitations.length > 0 && (
            <Card className="p-5">
              <h2 className="text-base font-bold text-[var(--text-strong)]">Invitaciones sin usar</h2>
              <ul className="mt-4 divide-y divide-[var(--border)]">
                {team.invitations.map((invitation) => (
                  <li key={invitation.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Link2 size={16} className="shrink-0 text-[var(--muted)]" />
                    <div className="min-w-0 flex-1 max-lg:basis-[calc(100%-2rem)]">
                      <p className="text-sm font-semibold text-[var(--text-strong)] [overflow-wrap:anywhere]">{invitation.nombre}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {LAB_ROLE_INFO[invitation.rol]?.label} · vence el {formatDate(invitation.expiresAt)}
                      </p>
                    </div>
                    <Button variant="outline" onClick={() => renewLink(invitation)}>
                      <RefreshCw size={16} /> Nuevo link
                    </Button>
                    <Button
                      variant="ghost"
                      aria-label={`Cancelar la invitación de ${invitation.nombre}`}
                      onClick={() => setConfirm({ kind: 'invite', id: invitation.id, name: invitation.nombre })}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card className="p-5">
            <h2 className="text-base font-bold text-[var(--text-strong)]">Qué ve cada rol</h2>
            <ul className="mt-3 space-y-2">
              {[LAB_ROLE.admin, LAB_ROLE.profesional, LAB_ROLE.recepcion].map((role) => (
                <li key={role} className="text-sm text-[var(--text)]">
                  <span className="font-semibold text-[var(--text-strong)]">{LAB_ROLE_INFO[role].label}:</span>{' '}
                  {LAB_ROLE_INFO[role].description}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onCreated={(created) => {
          setInviteOpen(false)
          setShownLink(created)
          fetchTeam()
        }}
      />
      <LinkModal invite={shownLink} onClose={() => setShownLink(null)} />
      <ConfirmDialog
        open={!!confirm}
        onCancel={() => setConfirm(null)}
        onConfirm={confirmRemove}
        loading={busy}
        danger
        title={confirm?.kind === 'member' ? 'Sacar del equipo' : 'Cancelar invitación'}
        confirmLabel={confirm?.kind === 'member' ? 'Sacar' : 'Cancelar invitación'}
        cancelLabel="Volver"
      >
        {confirm?.kind === 'member'
          ? `${confirm?.name} deja de tener acceso al panel en el momento.`
          : `El link de ${confirm?.name} deja de funcionar.`}
      </ConfirmDialog>
    </LabLayout>
  )
}
