import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useStore, useLookups } from '../lib/store'
import { ACTIVE_STATUSES, BOARD_COLUMNS } from '../lib/types'
import type { Shipment, ShipmentStatus } from '../lib/types'
import { kg, money, shortDate, isLate } from '../lib/format'
import { Icon } from '../components/Icon'
import { Avatar, EmptyState, Route, STATUS_COLOR, StatusPill } from '../components/ui'
import { useShell } from '../components/AppShell'

type View = 'board' | 'table'

export function Board() {
  const { data, actions, busy } = useStore()
  const { customers, drivers } = useLookups()
  const navigate = useNavigate()
  const { openNewShipment } = useShell()
  const [searchParams] = useSearchParams()

  const [view, setView] = useState<View>('board')
  const [query, setQuery] = useState('')
  const [customerId, setCustomerId] = useState(searchParams.get('customer') ?? '')
  const [onlyUnassigned, setOnlyUnassigned] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<ShipmentStatus | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.shipments.filter((shipment) => {
      if (customerId && shipment.customerId !== customerId) return false
      if (onlyUnassigned && shipment.driverId && shipment.vehicleId) return false
      if (!q) return true
      const haystack = [
        shipment.ref,
        shipment.origin,
        shipment.destination,
        shipment.cargo,
        customers.get(shipment.customerId)?.name ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [data.shipments, query, customerId, onlyUnassigned, customers])

  const active = filtered.filter((s) => ACTIVE_STATUSES.includes(s.status))
  const late = active.filter((s) => isLate(s.deliveryDue))
  const unassigned = active.filter((s) => !s.driverId || !s.vehicleId)

  const columns = BOARD_COLUMNS.map((column) => {
    const shipments = filtered
      .filter((s) => s.status === column.id)
      .sort((a, b) => a.deliveryDue.localeCompare(b.deliveryDue))
    return {
      ...column,
      shipments,
      weight: shipments.reduce((sum, s) => sum + s.weightKg, 0),
    }
  })

  const tableRows = [...filtered].sort((a, b) => {
    const rank = (status: ShipmentStatus) =>
      status === 'cancelled' ? 9 : BOARD_COLUMNS.findIndex((c) => c.id === status)
    return rank(a.status) - rank(b.status) || a.deliveryDue.localeCompare(b.deliveryDue)
  })

  const move = async (id: string, status: ShipmentStatus) => {
    const shipment = data.shipments.find((s) => s.id === id)
    if (!shipment || shipment.status === status) return
    await actions.moveShipment(id, status)
  }

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Operations board</h1>
          <p className="page-lede">
            Drag a card to move a load through its stages — each move is written to the shipment
            history. {active.length} active, {late.length} late, {unassigned.length} without a driver.
          </p>
        </div>
        <div className="filters">
          <div className="seg" role="tablist" aria-label="View">
            <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>
              Board
            </button>
            <button className={view === 'table' ? 'on' : ''} onClick={() => setView('table')}>
              Table
            </button>
          </div>
          <button className="btn btn-primary" onClick={openNewShipment}>
            <Icon name="plus" /> New shipment
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="search" style={{ width: 260, maxWidth: 'none' }}>
          <Icon name="search" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter by ref, city or cargo…"
            aria-label="Filter shipments"
          />
        </div>
        <select
          className="select"
          value={customerId}
          onChange={(event) => setCustomerId(event.target.value)}
          aria-label="Filter by customer"
        >
          <option value="">All customers</option>
          {data.customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
        <button
          className={`btn${onlyUnassigned ? ' btn-primary' : ''}`}
          onClick={() => setOnlyUnassigned((value) => !value)}
          aria-pressed={onlyUnassigned}
        >
          <Icon name="users" /> Unassigned only
        </button>
        {(query || customerId || onlyUnassigned) && (
          <button
            className="btn btn-ghost"
            onClick={() => {
              setQuery('')
              setCustomerId('')
              setOnlyUnassigned(false)
            }}
          >
            Clear
          </button>
        )}
        <span className="tiny muted" style={{ marginLeft: 'auto' }}>
          {filtered.length} shipments
        </span>
      </div>

      {view === 'board' ? (
        <div className="board">
          {columns.map((column) => (
            <section
              key={column.id}
              className={`column${dropTarget === column.id ? ' drop' : ''}`}
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                setDropTarget(column.id)
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropTarget(null)
              }}
              onDrop={(event) => {
                event.preventDefault()
                const id = event.dataTransfer.getData('text/plain') || dragging
                setDropTarget(null)
                setDragging(null)
                if (id) void move(id, column.id)
              }}
            >
              <header className="column-head">
                <span className="column-dot" style={{ background: STATUS_COLOR[column.id] }} />
                <span className="column-name">{column.label}</span>
                <span className="column-count">{column.shipments.length}</span>
              </header>

              <div className="column-body">
                {column.shipments.map((shipment) => (
                  <ShipmentCard
                    key={shipment.id}
                    shipment={shipment}
                    customerName={customers.get(shipment.customerId)?.name ?? 'Unknown customer'}
                    driverName={drivers.get(shipment.driverId ?? '')?.name ?? null}
                    onOpen={() => navigate(`/shipments/${shipment.id}`)}
                    onDragStart={() => setDragging(shipment.id)}
                    onDragEnd={() => {
                      setDragging(null)
                      setDropTarget(null)
                    }}
                    dragging={dragging === shipment.id}
                  />
                ))}

                {column.shipments.length === 0 && (
                  <div
                    className="tiny muted"
                    style={{
                      display: 'grid',
                      placeItems: 'center',
                      minHeight: 80,
                      border: '1px dashed #cfd6de',
                      borderRadius: 10,
                      textAlign: 'center',
                      padding: 8,
                    }}
                  >
                    {column.hint}
                  </div>
                )}

                {column.id === 'booked' && (
                  <button
                    className="btn btn-block btn-sm"
                    style={{ borderStyle: 'dashed', background: 'transparent', color: '#6b7683' }}
                    onClick={openNewShipment}
                  >
                    <Icon name="plus" /> Add shipment
                  </button>
                )}
              </div>

              <footer className="column-foot">
                {column.shipments.length > 0
                  ? `${kg(column.weight)} on board`
                  : 'No loads at this stage'}
              </footer>
            </section>
          ))}
        </div>
      ) : (
        <section className="card table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Ref</th>
                <th>Route</th>
                <th>Customer</th>
                <th>Driver</th>
                <th>Status</th>
                <th>Pickup</th>
                <th>Due</th>
                <th style={{ textAlign: 'right' }}>Weight</th>
                <th style={{ textAlign: 'right' }}>Price</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.map((shipment) => {
                const driver = drivers.get(shipment.driverId ?? '')
                const overdue =
                  ACTIVE_STATUSES.includes(shipment.status) && isLate(shipment.deliveryDue)
                return (
                  <tr
                    key={shipment.id}
                    className="clickable"
                    onClick={() => navigate(`/shipments/${shipment.id}`)}
                  >
                    <td>
                      <Link to={`/shipments/${shipment.id}`} className="mono">
                        {shipment.ref}
                      </Link>
                    </td>
                    <td>
                      <div className="cell-strong">
                        {shipment.origin} → {shipment.destination}
                      </div>
                      <div className="cell-sub">{shipment.cargo}</div>
                    </td>
                    <td>{customers.get(shipment.customerId)?.name ?? '—'}</td>
                    <td>
                      {driver ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                          <Avatar name={driver.name} />
                          {driver.name}
                        </span>
                      ) : (
                        <span className="muted">Unassigned</span>
                      )}
                    </td>
                    <td>
                      <StatusPill status={shipment.status} />
                    </td>
                    <td className="nowrap">{shortDate(shipment.pickupDate)}</td>
                    <td className="nowrap">
                      <span className={`chip${overdue ? ' late' : ''}`}>
                        {shortDate(shipment.deliveryDue)}
                      </span>
                    </td>
                    <td className="num" style={{ textAlign: 'right' }}>
                      {kg(shipment.weightKg)}
                    </td>
                    <td className="num" style={{ textAlign: 'right' }}>
                      {money(shipment.price)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {tableRows.length === 0 && (
            <EmptyState
              title="No shipments match these filters"
              text="Try clearing the search or choosing another customer."
            />
          )}
          {busy && <div className="tiny muted" style={{ padding: '8px 14px' }}>Saving…</div>}
        </section>
      )}
    </main>
  )
}

function ShipmentCard({
  shipment,
  customerName,
  driverName,
  onOpen,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  shipment: Shipment
  customerName: string
  driverName: string | null
  onOpen: () => void
  onDragStart: () => void
  onDragEnd: () => void
  dragging: boolean
}) {
  const late = ACTIVE_STATUSES.includes(shipment.status) && isLate(shipment.deliveryDue)

  return (
    <article
      className={`ship-card${dragging ? ' dragging' : ''}`}
      draggable
      tabIndex={0}
      role="button"
      aria-label={`${shipment.ref}, ${shipment.origin} to ${shipment.destination}`}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', shipment.id)
        event.dataTransfer.effectAllowed = 'move'
        onDragStart()
      }}
      onDragEnd={onDragEnd}
    >
      <div className="ship-card-top">
        <span className="ship-ref">{shipment.ref}</span>
        <span className={`chip${late ? ' late' : ''}`} style={{ marginLeft: 'auto' }}>
          {late ? 'late · ' : ''}
          {shortDate(shipment.deliveryDue)}
        </span>
      </div>

      <Route from={shipment.origin} to={shipment.destination} />
      <div className="route-meta">
        <span title={customerName}>{customerName}</span>
        <span>·</span>
        <span>{kg(shipment.weightKg)}</span>
      </div>

      <div className="ship-foot">
        {driverName ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <Avatar name={driverName} />
            <span
              className="tiny"
              style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            >
              {driverName}
            </span>
          </span>
        ) : (
          <span className="tiny" style={{ color: 'var(--warn)' }}>
            No driver
          </span>
        )}
        <span className="num" style={{ fontSize: 11.5 }}>
          {money(shipment.price)}
        </span>
      </div>
    </article>
  )
}
