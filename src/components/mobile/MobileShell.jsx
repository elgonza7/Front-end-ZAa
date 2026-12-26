import { useLayoutEffect, useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { MOBILE_TABS } from '../../config/nav.js'
import { MobileFooterContext } from '../../lib/mobileFooterContext.js'

function BottomNav({ badges }) {
  const { pathname } = useLocation()
  // Lo que no está en la barra (Pacientes, Configuración…) se abre desde "Más".
  const activeTo = MOBILE_TABS.find((tab) => tab.to === pathname || tab.also?.includes(pathname))?.to ?? '/dashboard/mas'

  return (
    <nav aria-label="Principal" className="grid grid-cols-5 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)]">
      {MOBILE_TABS.map(({ label, to, icon: Icon, badgeKey }) => {
        const active = to === activeTo
        const count = badges[badgeKey] ?? 0
        return (
          <NavLink
            key={to}
            to={to}
            end
            aria-current={active ? 'page' : undefined}
            aria-label={count > 0 ? `${label}, ${count} pendientes` : label}
            className={`flex h-16 flex-col items-center justify-center gap-1 text-[13px] leading-none ${
              active ? 'font-semibold text-[var(--accent)]' : 'text-[var(--muted)]'
            }`}
          >
            <span className="relative">
              <Icon size={22} />
              {count > 0 && (
                <span className="absolute -right-3 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </span>
            {label}
          </NavLink>
        )
      })}
    </nav>
  )
}

// Versión de celular del panel: encabezado de un renglón, contenido y barra
// abajo. Con `detail` se muestra el detalle encima de la lista, que queda
// montada pero oculta para volver al mismo lugar del scroll.
export default function MobileShell({ title, actions, alert, badges, detail, children }) {
  const [footerSlot, setFooterSlot] = useState(null)
  const listScroll = useRef(0)
  const detailOpen = useRef(false)
  const detailKey = detail?.key ?? null

  useEffect(() => {
    function onScroll() {
      if (!detailOpen.current) listScroll.current = window.scrollY
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    const wasOpen = detailOpen.current
    detailOpen.current = detailKey !== null
    if (detailKey !== null) window.scrollTo(0, 0)
    else if (wasOpen) window.scrollTo(0, listScroll.current)
  }, [detailKey])

  return (
    <div className="mobile-shell flex min-h-dvh flex-col bg-[var(--bg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className={`mx-auto flex h-14 w-full max-w-2xl items-center pr-2 ${detail ? 'pl-1' : 'pl-[18px]'}`}>
          {detail && (
            <button
              type="button"
              onClick={detail.onBack}
              aria-label="Volver"
              className="flex h-12 w-12 shrink-0 items-center justify-center text-[var(--text-strong)]"
            >
              <ChevronLeft size={24} />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-xl font-bold text-[var(--text-strong)]">{detail ? detail.title : title}</h1>
          <div className="flex shrink-0 items-center">{detail ? detail.actions : actions}</div>
        </div>
        {detail && alert}
      </header>

      <main className="relative flex flex-1 flex-col">
        <div
          inert={Boolean(detail)}
          className={detail ? 'invisible absolute h-0 w-full overflow-hidden' : 'page-transition mx-auto w-full max-w-2xl flex-1 px-[18px] pb-6'}
        >
          {children}
        </div>
        {detail && (
          <MobileFooterContext.Provider value={footerSlot}>
            <div key={detailKey} className="mobile-detail page-transition mx-auto w-full max-w-2xl flex-1 px-[18px] pb-6">
              {detail.content}
            </div>
          </MobileFooterContext.Provider>
        )}
      </main>

      <div className="sticky bottom-0 z-20">
        {detail ? <div ref={setFooterSlot} /> : (
          <>
            {alert}
            <BottomNav badges={badges} />
          </>
        )}
      </div>
    </div>
  )
}
