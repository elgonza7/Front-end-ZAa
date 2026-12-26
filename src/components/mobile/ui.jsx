import { Link } from 'react-router-dom'
import { ChevronRight, MoreHorizontal, Search, SlidersHorizontal, CheckCircle2 } from 'lucide-react'

// Piezas de las pantallas de celular: renglones en vez de tarjetas, un dato
// por renglón y todo lo que se toca de 44 px o más.

export function Row({ title, subtitle, subtitleClass = 'text-[var(--muted)]', icon: Icon, right, trailing, onClick, to, href, chevron = true, danger = false, disabled = false }) {
  const interactive = Boolean(onClick || to || href)
  const Tag = to ? Link : href ? 'a' : onClick ? 'button' : 'div'
  const props = to ? { to } : href ? { href, target: '_blank', rel: 'noopener noreferrer', onClick } : onClick ? { type: 'button', onClick, disabled } : {}
  return (
    <div className="flex items-center gap-3 border-b border-[var(--border)]/70">
      <Tag {...props} className={`flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left disabled:opacity-50 ${subtitle ? 'min-h-[68px]' : 'min-h-14'}`}>
        {Icon && <Icon size={21} className={`shrink-0 ${danger ? 'text-red-500' : 'text-[var(--accent)]'}`} />}
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-base font-semibold ${danger ? 'text-red-500' : 'text-[var(--text-strong)]'}`}>{title}</span>
          {subtitle && <span className={`mt-0.5 block truncate text-sm ${subtitleClass}`}>{subtitle}</span>}
        </span>
        {right && <span className="shrink-0 text-sm text-[var(--muted)]">{right}</span>}
        {interactive && chevron && <ChevronRight size={20} className="shrink-0 text-[var(--muted)]" />}
      </Tag>
      {trailing}
    </div>
  )
}

export function CountBadge({ value }) {
  return (
    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-600 px-1.5 text-[13px] font-bold text-white">{value}</span>
  )
}

export function DataRow({ label, value, mono = false }) {
  if (!value) return null
  return (
    <div className="flex min-h-[52px] items-center justify-between gap-4 border-b border-[var(--border)]/70 py-2.5">
      <span className="shrink-0 text-sm text-[var(--muted)]">{label}</span>
      <span className={`min-w-0 select-text text-right text-base font-semibold text-[var(--text-strong)] [overflow-wrap:anywhere] ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}

export function TextBlock({ label, children }) {
  if (!children) return null
  return (
    <div className="border-b border-[var(--border)]/70 py-3.5">
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-1 whitespace-pre-line text-base text-[var(--text-strong)] [overflow-wrap:anywhere]">{children}</p>
    </div>
  )
}

export function Label({ children }) {
  return <h2 className="pt-6 pb-1 text-sm font-medium text-[var(--muted)]">{children}</h2>
}

export function Tabs({ options, value, onChange }) {
  return (
    <div className="-mx-[18px] flex gap-6 overflow-x-auto border-b border-[var(--border)] px-[18px]" role="group">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={`h-12 shrink-0 whitespace-nowrap border-b-[3px] text-[15px] ${
            value === option.id
              ? 'border-[var(--accent)] font-semibold text-[var(--text-strong)]'
              : 'border-transparent text-[var(--muted)]'
          }`}
        >
          {option.label}
          {option.count > 0 && ` ${option.count}`}
        </button>
      ))}
    </div>
  )
}

export function IconButton({ icon: Icon = MoreHorizontal, label, onClick, href, className = '' }) {
  const classes = `flex h-12 w-11 shrink-0 items-center justify-center text-[var(--muted)] ${className}`
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={classes}>
        <Icon size={22} />
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} className={classes}>
      <Icon size={22} />
    </button>
  )
}

export function SearchBar({ value, onChange, placeholder, onFilter, filtered = false }) {
  return (
    <div className="flex gap-2.5 pt-3 pb-1.5">
      <div className="relative flex-1">
        <Search size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-11 pr-3 text-[var(--text-strong)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
        />
      </div>
      {onFilter && (
        <button
          type="button"
          onClick={onFilter}
          aria-label={filtered ? 'Filtros (hay filtros puestos)' : 'Filtros'}
          className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
            filtered ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--muted)]'
          }`}
        >
          <SlidersHorizontal size={20} />
          {filtered && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--accent)]" />}
        </button>
      )}
    </div>
  )
}

export function Empty({ children, icon: Icon = CheckCircle2 }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
      <Icon size={30} className="text-emerald-500" />
      <p className="text-base text-[var(--text)]">{children}</p>
    </div>
  )
}
