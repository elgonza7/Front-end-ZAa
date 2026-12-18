// Dato de un pedido de autorización (ícono + etiqueta + valor); no se muestra si está vacío.
export default function Field({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <p className="flex items-start gap-1.5 text-sm text-[var(--text)]">
      <Icon size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="text-[var(--muted)]">{label}:</span>{' '}
        <span className="font-medium text-[var(--text-strong)]">{value}</span>
      </span>
    </p>
  )
}
