import { ChevronDown, Send, Unlink } from 'lucide-react'
import LabLayout from '../layout/LabLayout.jsx'
import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import ConnectPanel from '../whatsapp/ConnectPanel.jsx'
import { DataRow, Row } from './ui.jsx'

function Fold({ title, children }) {
  return (
    <details className="group border-b border-[var(--border)]/70">
      <summary className="flex min-h-14 cursor-pointer items-center text-base justify-between font-semibold text-[var(--text-strong)]">
        {title} <ChevronDown size={20} className="text-[var(--muted)] transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-4 text-[15px] text-[var(--text)]">{children}</div>
    </details>
  )
}

export default function MobileWhatsApp({ help, connection, quality, businessProfile, onConnected, onTest, testing, testResult, onDisconnect, disconnecting, onUseAddress, addressCopied, children }) {
  const { connected } = connection
  const hasProfile = businessProfile && (businessProfile.vertical || businessProfile.email || businessProfile.address || businessProfile.description || businessProfile.websites?.length > 0)

  return (
    <LabLayout title="WhatsApp" headerActions={help}>
      <DataRow label="Estado" value={<Badge variant={connected ? 'success' : 'danger'}>{connected ? 'Conectado' : 'Desconectado'}</Badge>} />
      {connected ? (
        <>
          <DataRow label="Número" value={connection.displayPhoneNumber} />
          <DataRow label="Nombre" value={connection.verifiedName} />
          <DataRow label="Calidad" value={quality.text.replace('Calidad a', 'A').replace('Calidad m', 'M').replace('Calidad b', 'B')} />
          <p className="py-4 text-[15px] text-[var(--text)]">
            Abrí WhatsApp Business en el celular al menos <strong>una vez cada 14 días</strong>, o el asistente se pausa.
          </p>
          <Button variant="outline" className="min-h-12 w-full" onClick={onTest} disabled={testing}>
            <Send size={18} /> {testing ? 'Enviando…' : 'Enviar mensaje de prueba'}
          </Button>
          {testResult ? (
            <p role="status" className={`mt-2 text-sm ${testResult.ok ? 'text-emerald-500' : 'text-red-500'}`}>{testResult.message}</p>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">Va al teléfono de contacto. Antes, mandá un "hola" desde ese celular a tu número.</p>
          )}
          <div className="mt-4 border-t border-[var(--border)]/70">
            {hasProfile && (
              <Fold title="Perfil que ven tus pacientes">
                <DataRow label="Categoría" value={businessProfile.vertical} />
                <DataRow label="Mail" value={businessProfile.email} />
                <DataRow label="Web" value={businessProfile.websites?.join(', ')} />
                <DataRow label="Descripción" value={businessProfile.description} />
                <DataRow label="Dirección" value={businessProfile.address} />
                {businessProfile.address && (
                  <Button variant="outline" className="mt-3 min-h-11 w-full" onClick={onUseAddress} disabled={addressCopied}>
                    {addressCopied ? 'Dirección copiada' : 'Usar esta dirección en Configuración'}
                  </Button>
                )}
              </Fold>
            )}
            <Fold title="Qué cambia en tu celular">
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Tus chats, grupos e historial siguen igual.</li>
                <li>Los grupos y las llamadas no pasan por el asistente.</li>
                <li>Se apagan los mensajes temporales, la ubicación en vivo y las listas de difusión clásicas.</li>
              </ul>
            </Fold>
            <Row icon={Unlink} title={disconnecting ? 'Desvinculando…' : 'Desvincular WhatsApp'} danger chevron={false} disabled={disconnecting} onClick={onDisconnect} />
          </div>
        </>
      ) : (
        <div className="pt-5">
          <ConnectPanel onConnected={onConnected} />
        </div>
      )}
      {children}
    </LabLayout>
  )
}
