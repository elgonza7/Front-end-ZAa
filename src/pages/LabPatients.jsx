import { useEffect, useMemo, useState } from 'react'
import { Users, Search, Download, MessageCircle, X } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import Badge from '../components/ui/Badge.jsx'
import Button from '../components/ui/Button.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import { getPatients } from '../api/patientsService.js'

export function PacientesTutorial() {
  return (
    <>
      <p>
        Acá aparece <strong>cada persona que le escribió a tu laboratorio</strong> por WhatsApp, con
        la fecha del primer y del último mensaje.
      </p>
      <p>
        El nombre y el DNI salen de lo que el paciente le dio al asistente al pedir un resultado o
        una autorización. Si nunca lo hizo, se ve el nombre de su perfil de WhatsApp y el DNI queda
        vacío.
      </p>
      <p>
        Podés buscar por nombre, DNI o teléfono, filtrar por obra social y por fecha, y descargar la
        lista para abrirla en Excel. Tocá el teléfono para abrir el chat.
      </p>
    </>
  )
}

const inputClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]'

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function normalize(text) {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

function capitalize(text) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : ''
}

function downloadCsv(rows) {
  const header = ['Nombre', 'DNI', 'Teléfono', 'Obra social', 'Primer contacto', 'Último contacto', 'Mensajes', 'Último tema']
  const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const lines = [header, ...rows.map((p) => [
    p.name, p.dni, `+${p.phone}`, p.obraSocial, formatDate(p.firstContactAt), formatDate(p.lastContactAt), p.messageCount, p.lastTopic,
  ])].map((line) => line.map(escape).join(';'))
  // BOM para que Excel abra bien los acentos.
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `pacientes-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export default function LabPatients() {
  const [patients, setPatients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [obraSocial, setObraSocial] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  function fetchPatients() {
    getPatients()
      .then(setPatients)
      .catch((err) => setError(err.message || 'Revisá tu conexión e intentá de nuevo.'))
      .finally(() => setLoading(false))
  }

  useEffect(fetchPatients, [])

  function retry() {
    setLoading(true)
    setError('')
    fetchPatients()
  }

  const obrasSociales = useMemo(
    () => [...new Set(patients.map((p) => p.obraSocial).filter(Boolean))].sort(),
    [patients],
  )

  const visible = useMemo(() => {
    const q = normalize(query.trim())
    const digits = query.replace(/\D/g, '')
    const fromTime = from ? new Date(`${from}T00:00:00`).getTime() : null
    const toTime = to ? new Date(`${to}T23:59:59`).getTime() : null
    return patients.filter((p) => {
      if (q) {
        const matchesName = normalize(p.name).includes(q)
        const matchesNumber = digits.length >= 3 && ((p.dni || '').replace(/\D/g, '').includes(digits) || p.phone.includes(digits))
        if (!matchesName && !matchesNumber) return false
      }
      if (obraSocial && p.obraSocial !== obraSocial) return false
      const last = new Date(p.lastContactAt).getTime()
      if (fromTime !== null && last < fromTime) return false
      if (toTime !== null && last > toTime) return false
      return true
    })
  }, [patients, query, obraSocial, from, to])

  const hasFilters = query || obraSocial || from || to

  function clearFilters() {
    setQuery('')
    setObraSocial('')
    setFrom('')
    setTo('')
  }

  return (
    <LabLayout
      title="Pacientes"
      subtitle="Todas las personas que le escribieron a tu laboratorio"
      headerActions={
        <HelpButton title="Cómo funciona Pacientes">
          <PacientesTutorial />
        </HelpButton>
      }
    >
      {loading ? (
        <PageLoader />
      ) : error !== '' ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <div className="space-y-5">
          <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/10 text-[var(--accent)]">
                <Users size={21} />
              </div>
              <div>
                <p className="text-lg font-bold text-[var(--text-strong)]">
                  {patients.length} {patients.length === 1 ? 'paciente' : 'pacientes'}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {hasFilters ? `${visible.length} con los filtros aplicados` : 'Ordenados por el último mensaje'}
                </p>
              </div>
            </div>
            <Button variant="outline" className="px-4 py-2 text-sm" onClick={() => downloadCsv(visible)} disabled={visible.length === 0}>
              <Download size={15} /> Descargar para Excel
            </Button>
          </Card>

          <Card className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nombre, DNI o teléfono…"
                aria-label="Buscar paciente"
                className={`${inputClass} pl-9`}
              />
            </div>
            <select value={obraSocial} onChange={(event) => setObraSocial(event.target.value)} aria-label="Filtrar por obra social" className={inputClass}>
              <option value="">Todas las obras sociales</option>
              {obrasSociales.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
              Desde
              <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={inputClass} />
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
              Hasta
              <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className={inputClass} />
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1 justify-self-start text-xs text-[var(--muted)] hover:text-[var(--accent)]"
              >
                <X size={13} /> Limpiar filtros
              </button>
            )}
          </Card>

          {visible.length === 0 ? (
            <Card className="p-10 text-center text-sm text-[var(--muted)]">
              {patients.length === 0
                ? 'Todavía no le escribió nadie a tu laboratorio. Cuando lleguen mensajes, los pacientes aparecen acá.'
                : 'Ningún paciente coincide con esos filtros.'}
            </Card>
          ) : (
            <>
              {/* Escritorio: tabla */}
              <Card className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border)] text-xs text-[var(--muted)]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Paciente</th>
                      <th className="px-4 py-3 font-medium">DNI</th>
                      <th className="px-4 py-3 font-medium">Teléfono</th>
                      <th className="px-4 py-3 font-medium">Obra social</th>
                      <th className="px-4 py-3 font-medium">Último contacto</th>
                      <th className="px-4 py-3 font-medium">Último tema</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((p) => (
                      <tr key={p.phone} className="border-b border-[var(--border)]/60 last:border-0 hover:bg-[var(--bg)]/60">
                        <td className="px-4 py-3">
                          <p className="font-medium text-[var(--text-strong)]">{p.name || 'Sin nombre'}</p>
                          <p className="text-xs text-[var(--muted)]">Desde {formatDate(p.firstContactAt)} · {p.messageCount} mensajes</p>
                        </td>
                        <td className="px-4 py-3 text-[var(--text)]">{p.dni || '—'}</td>
                        <td className="px-4 py-3">
                          <a href={`https://wa.me/${p.phone}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[var(--text)] hover:text-[var(--accent)]">
                            +{p.phone} <MessageCircle size={13} />
                          </a>
                        </td>
                        <td className="px-4 py-3 text-[var(--text)]">{p.obraSocial || '—'}</td>
                        <td className="px-4 py-3 text-[var(--text)]">{formatDate(p.lastContactAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[var(--text)]">{capitalize(p.lastTopic) || '—'}</span>
                            {p.openRequests > 0 && <Badge variant="warning">Pedido abierto</Badge>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>

              {/* Celular: tarjetas */}
              <div className="space-y-3 md:hidden">
                {visible.map((p) => (
                  <Card key={p.phone} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-[var(--text-strong)]">{p.name || 'Sin nombre'}</p>
                      {p.openRequests > 0 && <Badge variant="warning">Pedido abierto</Badge>}
                    </div>
                    <div className="mt-2 space-y-1 text-sm text-[var(--text)]">
                      {p.dni && <p>DNI {p.dni}</p>}
                      {p.obraSocial && <p>{p.obraSocial}</p>}
                      <a href={`https://wa.me/${p.phone}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-[var(--accent)]">
                        +{p.phone} <MessageCircle size={13} />
                      </a>
                    </div>
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      Último contacto {formatDate(p.lastContactAt)}
                      {p.lastTopic ? ` · ${capitalize(p.lastTopic)}` : ''}
                    </p>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </LabLayout>
  )
}
