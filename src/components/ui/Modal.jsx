import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Rendered via portal into <body> so `position: fixed` always measures against
// the real viewport — a `backdrop-blur`/`filter` ancestor (e.g. the sticky
// dashboard header) would otherwise turn it into the fixed element's
// containing block and break centering.
// En pantallas chicas es una hoja que sube desde abajo; en la compu, una
// ventana centrada.
const MAX_WIDTH = {
  md: 'max-w-lg',
  lg: 'max-w-3xl',
}

export default function Modal({ open, onClose, title, children, size = 'md' }) {
  // Esc cierra el modal — hábito básico de teclado en cualquier diálogo.
  useEffect(() => {
    if (!open) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center lg:px-4">
      <div className="modal-backdrop touch-none absolute inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-pop relative flex max-h-[92dvh] w-full ${MAX_WIDTH[size] ?? MAX_WIDTH.md} flex-col rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] px-[18px] pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl lg:max-h-[85vh] lg:rounded-2xl lg:p-6`}
      >
        <div className="flex shrink-0 items-center justify-between">
          <h2 className="min-w-0 text-lg font-semibold lg:text-base text-[var(--text-strong)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="-mr-3 flex h-12 w-12 shrink-0 items-center justify-center text-[var(--muted)] hover:text-[var(--text-strong)] lg:mr-0 lg:h-auto lg:w-auto"
            aria-label="Cerrar"
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain lg:mt-4 lg:pr-1">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
