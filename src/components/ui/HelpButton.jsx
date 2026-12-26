import { useState } from 'react'
import { CircleHelp } from 'lucide-react'
import Modal from './Modal.jsx'

export default function HelpButton({ title, children, label = 'Tutorial' }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-[var(--accent-soft)] transition-colors max-lg:h-12 max-lg:w-11 max-lg:justify-center max-lg:text-[var(--muted)] lg:rounded-xl lg:border lg:border-[var(--border)] lg:px-3 lg:py-1.5 lg:hover:border-[var(--accent)] hover:text-[var(--accent)]"
      >
        <CircleHelp className="h-[22px] w-[22px] lg:h-3.5 lg:w-3.5" />
        <span className="hidden lg:inline">{label}</span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <div className="space-y-3 lg:max-h-[70vh] lg:overflow-y-auto lg:pr-1 text-sm text-[var(--text)]">
          {children}
        </div>
      </Modal>
    </>
  )
}
