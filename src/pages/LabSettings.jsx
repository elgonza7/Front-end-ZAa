import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Save, Upload, FileText, Trash2, Link as LinkIcon, ShieldCheck, Stethoscope, ArrowRight, CalendarClock } from 'lucide-react'
import LabLayout from '../components/layout/LabLayout.jsx'
import Card from '../components/ui/Card.jsx'
import Badge from '../components/ui/Badge.jsx'
import Switch from '../components/ui/Switch.jsx'
import Button from '../components/ui/Button.jsx'
import ImageDrop from '../components/ui/ImageDrop.jsx'
import MapsLink from '../components/ui/MapsLink.jsx'
import HelpButton from '../components/ui/HelpButton.jsx'
import PageLoader from '../components/ui/PageLoader.jsx'
import ErrorState from '../components/ui/ErrorState.jsx'
import { useToast } from '../lib/toastContext.js'
import {
  getLabProfile,
  updateLabSettings,
  uploadLogo,
  uploadBanner,
  getKnowledgeDocs,
  uploadKnowledgeDoc,
} from '../api/labService.js'
import { DELIVERY_METHODS } from '../lib/deliveryMethods.js'
import { useIsMobile } from '../lib/useIsMobile.js'
import MobileSettings from '../components/mobile/MobileSettings.jsx'

const PLACEHOLDER_INFO = `Ejemplo:
Horario de extracciones: lunes a viernes de 7:00 a 10:30. Sábados de 8:00 a 10:00.
Atención administrativa: lunes a viernes de 7:00 a 13:00 y de 17:00 a 20:00.
Feriados: cerrado. Si el viernes es feriado, el lunes abrimos a las 8:00.
Fin de semana largo del 20/12: no abrimos el sábado.
Entrega de resultados: rutina en 24-48 hs; hormonas entre 48 y 72 hs, a veces hasta una semana; cultivos 3 a 5 días.`

// Campos que se guardan con "Guardar configuración". Se manda solo lo que
// cambió respecto de lo cargado: con dos pestañas abiertas, mandar todo
// pisaba lo que se había guardado desde la otra.
const SETTINGS_FIELDS = [
  'businessName', 'ownerName', 'address', 'contactPhone', 'whatsappAbout',
  'handlesAppointments', 'handlesHumanHandoff', 'handoffNotifyEmail', 'handoffNotifyEmailAddress',
  'resultsDeliveryMethod', 'resultsPortalUrl', 'informacionImportante',
]

function normalized(value) {
  return value ?? ''
}

function changedSettings(form, saved) {
  if (!form || !saved) return {}
  const changes = {}
  for (const field of SETTINGS_FIELDS) {
    if (normalized(form[field]) !== normalized(saved[field])) changes[field] = form[field] ?? ''
  }
  return changes
}

// En el celular las explicaciones van detrás del "?" de cada sección.
const MOBILE_HELP = {
  datos: (
    <>
      <p>
        El logo y el banner son opcionales. Si tenés WhatsApp conectado, el logo también pasa a ser la foto de perfil de
        tu WhatsApp Business (imagen cuadrada, JPG o PNG, de al menos 640×640).
      </p>
      <p>Al guardar, el nombre, la dirección y la descripción se actualizan solos en tu perfil de WhatsApp.</p>
      <p>
        El nombre grande que se ve arriba en WhatsApp lo aprueba Meta: se cambia desde el celular, en WhatsApp Business →
        Herramientas para la empresa → Perfil de empresa → tocá el nombre.
      </p>
    </>
  ),
  horarios: (
    <p>
      Escribí con tus palabras los horarios, feriados y todo lo que sea propio de tu laboratorio. El asistente usa esto
      antes que cualquier otra información. Actualizalo cuando haya un feriado o un fin de semana largo.
    </p>
  ),
  resultados: <p>El asistente adapta el mensaje de "Ver resultados" según cómo trabaje tu laboratorio.</p>,
  documentos: (
    <p>
      Subí cartillas y requisitos en PDF. El asistente lee el texto y lo consulta cuando un paciente pregunta algo que no
      está en el flujo.
    </p>
  ),
}

export default function LabSettings() {
  const isMobile = useIsMobile()
  const [form, setForm] = useState(null)
  // Lo último que se cargó/guardó: para saber qué cambió.
  const [saved, setSaved] = useState(null)
  const [logoUploading, setLogoUploading] = useState(false)
  const [bannerUploading, setBannerUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [docs, setDocs] = useState([])
  const [docUploading, setDocUploading] = useState(false)
  const [securityPhone, setSecurityPhone] = useState('')
  const [loadError, setLoadError] = useState('')
  const toast = useToast()

  function loadSettings() {
    Promise.all([getLabProfile(), getKnowledgeDocs()])
      .then(([profile, knowledgeDocs]) => {
        setForm(profile)
        setSaved(profile)
        setSecurityPhone(profile.securityPhone || '')
        setDocs(knowledgeDocs)
      })
      .catch((err) => setLoadError(err.message || 'No se pudo cargar la configuración.'))
  }

  useEffect(loadSettings, [])

  function retryLoad() {
    setLoadError('')
    loadSettings()
  }

  const pendingChanges = changedSettings(form, saved)
  const dirty = Object.keys(pendingChanges).length > 0

  // Cerrar la pestaña con cambios sin guardar: el navegador pregunta.
  useEffect(() => {
    if (!dirty) return undefined
    function warn(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleLogoSelect(file) {
    setLogoUploading(true)
    try {
      const { logoUrl, whatsappSynced, whatsappMessage } = await uploadLogo(file)
      set('logoUrl', logoUrl)
      if (whatsappSynced === true) {
        toast.success('Logo guardado. También se cambió la foto de perfil de tu WhatsApp Business.')
      } else if (whatsappSynced === false) {
        toast.error(whatsappMessage || 'El logo se guardó, pero no se pudo cambiar la foto de WhatsApp.')
      }
    } catch (err) {
      toast.error(err.message || 'No se pudo subir el logo. Probá con otra imagen.')
    } finally {
      setLogoUploading(false)
    }
  }

  async function handleBannerSelect(file) {
    setBannerUploading(true)
    try {
      const { bannerUrl } = await uploadBanner(file)
      set('bannerUrl', bannerUrl)
    } catch (err) {
      toast.error(err.message || 'No se pudo subir el banner. Probá con otra imagen.')
    } finally {
      setBannerUploading(false)
    }
  }

  async function handleSave(event) {
    event?.preventDefault()
    if (!dirty) {
      toast.success('No hay cambios para guardar')
      return
    }
    setSaving(true)
    try {
      const updated = await updateLabSettings(pendingChanges)
      // Se conserva lo que se haya escrito mientras se guardaba.
      setForm((prev) => {
        const next = { ...updated }
        for (const field of SETTINGS_FIELDS) {
          if (normalized(prev[field]) !== normalized(form[field])) next[field] = prev[field]
        }
        return { ...prev, ...next }
      })
      setSaved(updated)
      toast.success('Cambios guardados')
    } catch (err) {
      toast.error(err.message || 'No se pudieron guardar los cambios. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDocUpload(event) {
    const file = event.target.files?.[0]
    if (!file) return
    setDocUploading(true)
    try {
      const newDoc = await uploadKnowledgeDoc(file)
      setDocs((prev) => [newDoc, ...prev])
      toast.success('Documento subido')
    } catch (err) {
      toast.error(err.message || 'No se pudo subir el documento.')
    } finally {
      setDocUploading(false)
      event.target.value = ''
    }
  }

  function handleRemoveDoc(id) {
    setDocs((prev) => prev.filter((doc) => doc.id !== id))
  }

  if (loadError) {
    return (
      <LabLayout title="Configuración" userLabel="Error">
        <ErrorState message={loadError} onRetry={retryLoad} />
      </LabLayout>
    )
  }

  if (!form) {
    return (
      <LabLayout title="Configuración" userLabel="Cargando…">
        <PageLoader />
      </LabLayout>
    )
  }

  // Cada tarjeta se usa en la compu (todas juntas) y en el celular (una por pantalla).
  const brandCard = (
    <Card className="m-flat p-6">
      <h2 className="m-hide text-sm font-semibold text-[var(--text-strong)]">Marca y datos del laboratorio</h2>
      <p className="m-hide mt-1 text-xs text-[var(--muted)]">
        El logo y el banner son opcionales — se muestran en el panel y en el enlace de resultados. Si
        tenés WhatsApp conectado, <strong>el logo también pasa a ser la foto de perfil de tu WhatsApp
        Business</strong> (usá una imagen cuadrada, JPG o PNG, de al menos 640×640).
      </p>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <ImageDrop
          label="Logo"
          value={form.logoUrl}
          uploading={logoUploading}
          height={120}
          onSelect={handleLogoSelect}
          onRemove={() => set('logoUrl', null)}
        />
        <ImageDrop
          label="Banner (opcional)"
          value={form.bannerUrl}
          uploading={bannerUploading}
          height={120}
          onSelect={handleBannerSelect}
          onRemove={() => set('bannerUrl', null)}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lab-settings-nombre-del-laboratorio" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Nombre del laboratorio</label>
          <input
            id="lab-settings-nombre-del-laboratorio"
            type="text"
            value={form.businessName}
            onChange={(event) => set('businessName', event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label htmlFor="lab-settings-titular-responsable" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Titular / Responsable</label>
          <input
            id="lab-settings-titular-responsable"
            type="text"
            value={form.ownerName}
            onChange={(event) => set('ownerName', event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label htmlFor="lab-settings-direccion" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Dirección</label>
          <input
            id="lab-settings-direccion"
            type="text"
            value={form.address}
            onChange={(event) => set('address', event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
          <MapsLink address={form.address} />
        </div>
        <div>
          <label htmlFor="lab-settings-telefono-de-contacto" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">Teléfono de contacto</label>
          <input
            id="lab-settings-telefono-de-contacto"
            type="text"
            value={form.contactPhone}
            onChange={(event) => set('contactPhone', event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lab-settings-descripcion-para-whatsapp-se-ve-" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
            Descripción para WhatsApp (se ve en "Info. del contacto")
          </label>
          <input
            id="lab-settings-descripcion-para-whatsapp-se-ve-"
            type="text"
            maxLength={139}
            value={form.whatsappAbout ?? ''}
            onChange={(event) => set('whatsappAbout', event.target.value)}
            placeholder='Ej: "Laboratorio de análisis clínicos — turnos y resultados por WhatsApp"'
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)]"
          />
          <p className="m-hide mt-1.5 text-xs text-[var(--muted)]">
            Al guardar, esto (junto con Dirección y Nombre del laboratorio) se actualiza automáticamente
            en el perfil real de WhatsApp Business — se aplica cuando ya conectaste tu número. El
            nombre grande que se ve arriba del todo en WhatsApp no se cambia desde acá: lo revisa y
            aprueba Meta. Para cambiarlo, en el celular abrí WhatsApp Business → Herramientas para la
            empresa → Perfil de empresa → tocá el nombre. Meta lo revisa (puede tardar unos días).
          </p>
        </div>
      </div>
    </Card>
  )
  const infoCard = (
    <Card className="m-flat p-6">
      <h2 className="m-hide flex items-center gap-2 text-sm font-semibold text-[var(--text-strong)]">
        <CalendarClock size={16} className="text-[var(--accent)]" />
        Horarios, feriados e información importante
      </h2>
      <p className="m-hide mt-1 text-xs text-[var(--muted)]">
        Escribí acá, con tus palabras y con todo el detalle que haga falta, los horarios de atención y
        cualquier cosa específica de tu laboratorio. El asistente lo usa <strong>antes que cualquier
        otra información</strong> y no inventa nada que no esté cargado. Actualizalo cuando haya un
        feriado o un fin de semana largo.
      </p>
      <label htmlFor="lab-settings-info-importante" className="sr-only">
        Horarios, feriados e información importante
      </label>
      <textarea
        id="lab-settings-info-importante"
        rows={10}
        maxLength={6000}
        value={form.informacionImportante ?? ''}
        onChange={(event) => set('informacionImportante', event.target.value)}
        placeholder={PLACEHOLDER_INFO}
        className="mt-4 w-full max-lg:min-h-[55dvh] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-strong)] outline-none placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)]"
      />
      <p className="mt-1 text-right text-xs text-[var(--muted)]">
        {(form.informacionImportante ?? '').length} / 6000
      </p>
    </Card>
  )
  const rulesCard = (
    <Card className="m-flat p-6">
      <h2 className="m-hide text-sm font-semibold text-[var(--text-strong)]">Reglas del asistente</h2>
      <p className="m-hide mt-1 text-xs text-[var(--muted)]">
        Estas opciones habilitan o quitan ramas enteras del flujo de conversación.
      </p>

      <div className="mt-4 space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
          <div>
            <p className="text-sm text-[var(--text-strong)]">Este laboratorio maneja turnos</p>
            <p className="text-xs text-[var(--muted)]">Muestra u oculta la rama "Sacar turno" en el flujo.</p>
          </div>
          <Switch checked={form.handlesAppointments} onChange={(v) => set('handlesAppointments', v)} />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
          <div>
            <p className="text-sm text-[var(--text-strong)]">Permitir atención humana</p>
            <p className="text-xs text-[var(--muted)]">
              Habilita la rama "Hablar con un humano": pausa las respuestas automáticas y avisa
              al laboratorio.
            </p>
          </div>
          <Switch checked={form.handlesHumanHandoff} onChange={(v) => set('handlesHumanHandoff', v)} />
        </div>

        {form.handlesHumanHandoff && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[var(--text-strong)]">Avisarme por email</p>
                <p className="text-xs text-[var(--muted)]">
                  Además del aviso en el panel, recibí un email cada vez que un paciente pida
                  hablar con un humano.
                </p>
              </div>
              <Switch checked={form.handoffNotifyEmail} onChange={(v) => set('handoffNotifyEmail', v)} />
            </div>
            {form.handoffNotifyEmail && (
              <input
                type="email"
                value={form.handoffNotifyEmailAddress}
                onChange={(event) => set('handoffNotifyEmailAddress', event.target.value)}
                placeholder="email@tulaboratorio.com"
                className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
              />
            )}
          </div>
        )}
      </div>
    </Card>
  )
  const resultsCard = (
    <Card className="m-flat p-6">
      <h2 className="m-hide text-sm font-semibold text-[var(--text-strong)]">Entrega de resultados</h2>
      <p className="m-hide mt-1 text-xs text-[var(--muted)]">
        El bot adapta el mensaje de "Ver resultados" según cómo trabaje tu laboratorio.
      </p>

      <div className="mt-4 space-y-2">
        {DELIVERY_METHODS.map((method) => (
          <label
            key={method.value}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors ${
              form.resultsDeliveryMethod === method.value
                ? 'border-[var(--accent)]/40 bg-[var(--accent)]/5'
                : 'border-[var(--border)] bg-[var(--bg)]'
            }`}
          >
            <input
              type="radio"
              name="deliveryMethod"
              className="mt-0.5"
              checked={form.resultsDeliveryMethod === method.value}
              onChange={() => set('resultsDeliveryMethod', method.value)}
            />
            <span className="text-sm text-[var(--text-strong)]">{method.label}</span>
          </label>
        ))}
      </div>

      {form.resultsDeliveryMethod === 'PORTAL' && (
        <div className="mt-4">
          <label htmlFor="lab-settings-url-del-portal-de-resultados" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">URL del portal de resultados</label>
          <input
            id="lab-settings-url-del-portal-de-resultados"
            type="text"
            value={form.resultsPortalUrl}
            onChange={(event) => set('resultsPortalUrl', event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] outline-none focus:border-[var(--accent)]"
          />
        </div>
      )}
    </Card>
  )
  const docsCard = (
    <Card className="m-flat mt-6 p-6">
      <div className="m-hide flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[var(--text-strong)]">Base de conocimiento</h2>
        <HelpButton title="Cómo funciona la Base de conocimiento" label="¿Cómo funciona?">
          <p>
            Los PDF que subís acá (cartillas de obras sociales, requisitos de estudios, horarios
            de sucursales) se guardan en el almacenamiento del laboratorio y el backend les{' '}
            <strong>extrae el texto automáticamente</strong>. Ese texto queda disponible como
            contexto de referencia para la IA: cuando un paciente pregunta algo que no está
            cubierto por una rama del flujo, el asistente puede consultar esta información antes
            de responder.
          </p>
          <p>
            Es distinto del botón <strong>"Mejorar con IA"</strong> que ves en el editor del
            flujo de conversación: ese botón solo corrige ortografía y prolija el mensaje puntual
            que estás escribiendo en ese momento — no lee ni usa estos PDF.
          </p>
          <p className="text-xs text-[var(--muted)]">
            En resumen: la Base de conocimiento le da información al bot; "Mejorar con IA" te
            ayuda a redactar mejor un mensaje.
          </p>
        </HelpButton>
      </div>
      <p className="m-hide mt-1 text-xs text-[var(--muted)]">
        Subí cartillas médicas en PDF para que la IA responda con tu información.
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border)] px-4 py-3 text-sm text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]">
          <Upload size={16} />
          {docUploading ? 'Subiendo…' : 'Subir cartilla médica PDF'}
          <input type="file" accept="application/pdf" className="hidden" onChange={handleDocUpload} />
        </label>
        <Button variant="outline" className="m-hide px-4 py-3 text-sm" type="button">
          <LinkIcon size={16} />
          Agregar URL
        </Button>
      </div>

      <ul className="mt-4 space-y-2">
        {docs.map((doc) => (
          <li
            key={doc.id}
            className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <FileText size={16} className="shrink-0 text-[var(--accent)]" />
              <div className="min-w-0">
                <p className="truncate text-sm text-[var(--text-strong)]">{doc.name}</p>
                <p className="text-xs text-[var(--muted)]">
                  {doc.size} · {doc.uploadedAt}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleRemoveDoc(doc.id)}
              className="flex shrink-0 items-center justify-center text-[var(--muted)] max-lg:-my-2.5 max-lg:-mr-3.5 max-lg:h-14 max-lg:w-12 hover:text-red-400"
              aria-label={`Eliminar ${doc.name}`}
            >
              <Trash2 size={16} />
            </button>
          </li>
        ))}
        {docs.length === 0 && (
          <p className="py-4 text-center text-xs text-[var(--muted)]">Todavía no subiste documentos.</p>
        )}
      </ul>
    </Card>
  )

  if (isMobile) {
    return (
      <MobileSettings
        content={{ datos: brandCard, horarios: infoCard, reglas: rulesCard, resultados: resultsCard, documentos: docsCard }}
        help={MOBILE_HELP}
        dirty={dirty}
        saving={saving}
        onSave={handleSave}
      />
    )
  }

  return (
    <LabLayout title="Configuración" subtitle="Marca, reglas del asistente y base de conocimiento">
      <form onSubmit={handleSave} className="space-y-6">
        {brandCard}

        {infoCard}

        <Card className="p-6 opacity-60">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--text-strong)]">
              <ShieldCheck size={16} className="text-[var(--accent)]" />
              Seguridad
            </h2>
            <Badge variant="neutral">Próximamente</Badge>
          </div>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Vas a poder cargar un teléfono para recibir por SMS un código extra cada vez que
            restablezcas la contraseña de esta cuenta (además del link que llega por email). Esta
            función todavía no está disponible.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="lab-settings-telefono-de-seguridad-con-codigo" className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                Teléfono de seguridad (con código de país, ej. +5491122334455)
              </label>
              <input
                id="lab-settings-telefono-de-seguridad-con-codigo"
                type="text"
                disabled
                value={securityPhone}
                onChange={(event) => setSecurityPhone(event.target.value)}
                placeholder="Todavía no disponible"
                className="w-full cursor-not-allowed rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] placeholder:text-[var(--muted)]/60 outline-none"
              />
            </div>
            <Button type="button" variant="outline" disabled className="px-4 py-2.5 text-sm">
              Guardar teléfono
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {rulesCard}

        {resultsCard}
        </div>

        <Link
          to="/dashboard/obras-sociales"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors hover:border-[var(--accent)]"
        >
          <span className="flex items-center gap-3">
            <Stethoscope size={20} className="text-[var(--accent)]" />
            <span>
              <span className="block text-sm font-semibold text-[var(--text-strong)]">Obras sociales</span>
              <span className="block text-xs text-[var(--muted)]">Ahora tienen su propia pantalla en el menú: elegí cuáles aceptás y sus requisitos.</span>
            </span>
          </span>
          <ArrowRight size={18} className="shrink-0 text-[var(--muted)]" />
        </Link>

        <Button type="submit" disabled={saving} className="px-4 py-2.5 text-sm">
          <Save size={16} />
          {saving ? 'Guardando…' : 'Guardar configuración'}
        </Button>

        {/* El botón de arriba queda al final de un formulario largo: en el
            celular era fácil irse sin guardar. Esta barra lo recuerda. */}
        {dirty && (
          <div className="toast-in sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/50 bg-[var(--surface)] p-3 shadow-lg">
            <span className="text-sm text-[var(--text-strong)]">Tenés cambios sin guardar</span>
            <Button type="submit" disabled={saving} className="px-4 py-2 text-xs">
              <Save size={14} />
              {saving ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        )}
      </form>

      {docsCard}
    </LabLayout>
  )
}
