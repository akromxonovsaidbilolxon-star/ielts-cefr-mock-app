import { useEffect, useId, useRef, type ReactNode } from 'react'
import type { ShipmentStatus } from '../lib/types'
import { STATUS_LABEL } from '../lib/types'
import { Icon } from './Icon'

export const STATUS_COLOR: Record<ShipmentStatus, string> = {
  booked: '#8b94a0',
  picked_up: '#5b3fd6',
  in_transit: '#175cd3',
  customs: '#b7791f',
  delivered: '#07724a',
  cancelled: '#b42318',
}

export function StatusPill({ status, plain }: { status: ShipmentStatus; plain?: boolean }) {
  return (
    <span className={`pill pill-${status}${plain ? ' pill-plain' : ''}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

export function Route({
  from,
  to,
  size = 'md',
}: {
  from: string
  to: string
  size?: 'sm' | 'md'
}) {
  return (
    <div className="route" style={size === 'sm' ? { fontSize: 12.5 } : undefined}>
      <span title={from}>{from}</span>
      <Icon name="arrow-right" className="arrow" size={size === 'sm' ? 13 : 15} />
      <span title={to}>{to}</span>
    </div>
  )
}

export function KpiCard({
  label,
  value,
  foot,
  delta,
  icon,
}: {
  label: string
  value: string
  foot?: ReactNode
  delta?: { value: string; direction: 'up' | 'down' }
  icon?: ReactNode
}) {
  return (
    <div className="kpi">
      <div className="kpi-label">
        {icon}
        {label}
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">
        {delta && (
          <span className={`kpi-delta ${delta.direction}`}>
            {delta.direction === 'up' ? '▲' : '▼'} {delta.value}
          </span>
        )}
        {foot}
      </div>
    </div>
  )
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string
  text?: string
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <div className="empty-title">{title}</div>
      {text && <p className="empty-text">{text}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ height = 20, width = '100%' }: { height?: number; width?: number | string }) {
  return <div className="skeleton" style={{ height, width }} />
}

export function Dialog({
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidth = 640,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  maxWidth?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={ref}
        style={{ maxWidth }}
      >
        <div className="dialog-head">
          <div>
            <div className="dialog-title" id={titleId}>
              {title}
            </div>
            {subtitle && <div className="dialog-sub">{subtitle}</div>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" size={17} />
          </button>
        </div>
        {children}
        {footer && <div className="dialog-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`field${error ? ' has-error' : ''}${className ? ' ' + className : ''}`}>
      <label>
        {label}
        {hint && <span className="hint">{hint}</span>}
      </label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}

export function Avatar({ name, large }: { name: string; large?: boolean }) {
  const letters = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
  return <span className={`avatar${large ? ' lg' : ''}`}>{letters || '—'}</span>
}
