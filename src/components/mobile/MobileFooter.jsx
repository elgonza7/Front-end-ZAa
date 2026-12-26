import { useContext } from 'react'
import { createPortal } from 'react-dom'
import { MobileFooterContext } from '../../lib/mobileFooterContext.js'

// Botones de una pantalla de detalle: en el celular van fijos abajo; en la
// compu (o dentro de un modal) quedan donde están, con `className`.
export default function MobileFooter({ children, className = '', stack = false }) {
  const slot = useContext(MobileFooterContext)
  if (!slot) return className ? <div className={className}>{children}</div> : null
  return createPortal(
    <div className="border-t border-[var(--border)] bg-[var(--bg)] pb-[env(safe-area-inset-bottom)]">
      <div className={`mx-auto flex w-full max-w-2xl gap-2.5 px-[18px] py-3 [&>*]:min-h-12 [&>*]:flex-1 [&>span]:hidden ${stack ? 'flex-col' : ''}`}>
        {children}
      </div>
    </div>,
    slot,
  )
}
