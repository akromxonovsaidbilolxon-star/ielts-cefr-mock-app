import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useStore, useLookups } from '../lib/store'
import { ACTIVE_STATUSES, STATUS_FLOW, STATUS_LABEL } from '../lib/types'
import type { ShipmentStatus } from '../lib/types'
import { dateTime, daysBetween, isLate, kg, money, relative, shortDate } from '../lib/format'
import { Icon } from '../components/Icon'
import { Avatar, EmptyState, StatusPill } from '../components/ui'

export function ShipmentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, actions, busy } = useStore()
  const { customers, drivers, vehicles } = useLookups()
  const [note, setNote] = useState('')

  const shipment = data.shipments.find((s) => s.id === id)

  if (!shipment) {
    return (
      <main className="page">
        <EmptyState
          title="Shipment not found"
          text="It may have been deleted, or the link is out of date."
          action={
            <Link className="btn" to="/shipments" style={{ marginTop: 8 }}>
              Back to the board
            </Link>
          }
        />
      </main>
    )
  }

  const customer = customers.get(shipment.customerId)
  const driver = drivers.get(shipment.driverId ?? '')
  const vehicle = vehicles.get(shipment.vehicleId ?? '')
  const events = data.events
    .filter((event) => event.shipmentId === shipment.id)
    .sort((a, b) => b.at.localeCompare(a.at))
  const late = ACTIVE_STATUSES.includes(shipment.status) && isLate(shipment.deliveryDue)
  const currentIndex = STATUS_FLOW.indexOf(shipment.status)
  const transitDays = daysBetween(shipment.pickupDate, shipment.deliveryDue)
  const isInternational = !['Tashkent', 'Samarkand', 'Bukhara', 'Andijan', 'Fergana', 'Namangan', 'Navoiy', 'Termez', 'Nukus'].includes(
    shipment.destination,
  )

  const docs = [
    { name: 'CMR / waybill', ok: Boolean(shipment.driverId), note: 'Issued with the driver' },
    { name: 'Commercial invoice', ok: true, note: 'Attached at booking' },
    {
      name: 'Cargo photos',
      ok: ['picked_up', 'in_transit', 'customs', 'delivered'].includes(shipment.status),
      note: 'Taken at loading',
    },
    {
      name: 'Customs declaration',
      ok: shipment.status === 'delivered' || !isInternational,
      note: isInternational ? 'Required for this route' : 'Domestic route',
    },
  ]

  const move = (status: ShipmentStatus) => {
    if (status === shipment.status) return
    void actions.moveShipment(shipment.id, status)
  }

  return (
    <main className="page">
      <div className="crumbs">
        <Link to="/shipments">Operations board</Link>
        <Icon name="chevron-right" size={12} />
        <span className="mono">{shipment.ref}</span>
      </div>

      <div className="detail-grid">
        <div className="stack">
          <section className="card hero">
            <div className="hero-top">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="hero-ref">{shipment.ref}</div>
                <div className="hero-route">
                  <span>{shipment.origin}</span>
                  <Icon name="arrow-right" className="arrow" size={22} />
                  <span>{shipment.destination}</span>
                </div>
                <div className="route-meta" style={{ marginTop: 6 }}>
                  <StatusPill status={shipment.status} />
                  <span>{shipment.cargo}</span>
                  {late && <span className="chip late">Past due</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {shipment.status !== 'delivered' && shipment.status !== 'cancelled' && (
                  <button className="btn" onClick={() => move('delivered')} disabled={busy}>
                    <Icon name="check" /> Mark delivered
                  </button>
                )}
                <Link className="btn btn-ghost" to="/shipments">
                  Close
                </Link>
              </div>
            </div>

            <div className="hero-facts">
              <div>
                <div className="fact-label">Pickup</div>
                <div className="fact-value">{shortDate(shipment.pickupDate)}</div>
                <div className="tiny muted">{relative(shipment.pickupDate + 'T08:00:00')}</div>
              </div>
              <div>
                <div className="fact-label">Delivery due</div>
                <div className="fact-value" style={late ? { color: 'var(--danger)' } : undefined}>
                  {shortDate(shipment.deliveryDue)}
                </div>
                <div className="tiny muted">
                  {shipment.status === 'delivered' && shipment.deliveredAt
                    ? `Delivered ${shortDate(shipment.deliveredAt.slice(0, 10))}`
                    : `${transitDays} day window`}
                </div>
              </div>
              <div>
                <div className="fact-label">Weight</div>
                <div className="fact-value">{kg(shipment.weightKg)}</div>
                <div className="tiny muted">{vehicle ? vehicle.kind : 'No vehicle assigned'}</div>
              </div>
              <div>
                <div className="fact-label">Freight price</div>
                <div className="fact-value">{money(shipment.price)}</div>
                <div className="tiny muted">USD, excl. duties</div>
              </div>
            </div>
          </section>

          {shipment.status === 'cancelled' ? (
            <div className="banner">
              <Icon name="alert" size={15} />
              This shipment was cancelled. It is kept for the record and is not counted as active.
            </div>
          ) : (
            <section className="card">
              <div className="card-head">
                <div className="card-title">Stage</div>
                <div className="card-sub" style={{ marginLeft: 'auto' }}>
                  Click a stage to move the load
                </div>
              </div>
              <div className="stepper">
                {STATUS_FLOW.map((status, index) => {
                  const state =
                    index < currentIndex ? 'done' : index === currentIndex ? 'current' : ''
                  return (
                    <div className="step" key={status}>
                      <button
                        type="button"
                        className={`step ${state}`}
                        style={{
                          border: 0,
                          background: 'none',
                          padding: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flex: 1,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                        onClick={() => move(status)}
                        disabled={busy}
                        aria-current={state === 'current' ? 'step' : undefined}
                      >
                        <span className="step-dot">{index < currentIndex ? <Icon name="check" size={11} /> : index + 1}</span>
                        <span>
                          <span className="step-label" style={{ display: 'block' }}>
                            {STATUS_LABEL[status]}
                          </span>
                        </span>
                      </button>
                      {index < STATUS_FLOW.length - 1 && (
                        <span className={`step-bar${index < currentIndex ? ' done' : ''}`} />
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          <section className="card">
            <div className="card-head">
              <div className="card-title">History</div>
              <div className="card-sub" style={{ marginLeft: 'auto' }}>
                {events.length} entries
              </div>
            </div>
            <div className="timeline">
              {events.map((event, index) => (
                <div className="tl-item" key={event.id}>
                  <div className="tl-rail">
                    <span className={`tl-dot${index === 0 ? ' on' : ''}`} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
                      <span className="tl-title">{event.title}</span>
                      {event.status && event.status !== 'cancelled' && (
                        <StatusPill status={event.status} plain />
                      )}
                    </div>
                    <div className="tl-meta">
                      {dateTime(event.at)} · {relative(event.at)}
                    </div>
                    {event.note && <div className="tl-note">{event.note}</div>}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ padding: '0 16px 16px' }}>
              <div className="note-box">
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Add an operational note — a call with the driver, a delay reason, a customs request…"
                />
                <div className="note-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={!note.trim() || busy}
                    onClick={async () => {
                      await actions.addNote(shipment.id, note.trim())
                      setNote('')
                    }}
                  >
                    <Icon name="note" size={13} /> Add note
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="panel">
          <section className="card">
            <div className="panel-section">
              <div className="panel-label">Customer</div>
              <div className="person">
                <Avatar name={customer?.name ?? 'Unknown'} large />
                <div style={{ minWidth: 0 }}>
                  <div className="person-name">{customer?.name ?? 'Unknown customer'}</div>
                  <div className="person-sub">{customer?.contact}</div>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                {customer?.phone && (
                  <a className="kv" href={`tel:${customer.phone.replace(/\s/g, '')}`}>
                    <span className="kv-k">
                      <Icon name="phone" size={13} /> Phone
                    </span>
                    <span className="kv-v">{customer.phone}</span>
                  </a>
                )}
                {customer?.email && (
                  <a className="kv" href={`mailto:${customer.email}`}>
                    <span className="kv-k">
                      <Icon name="mail" size={13} /> Email
                    </span>
                    <span className="kv-v" style={{ fontSize: 11.5 }}>{customer.email}</span>
                  </a>
                )}
                <div className="kv">
                  <span className="kv-k">
                    <Icon name="pin" size={13} /> City
                  </span>
                  <span className="kv-v">{customer?.city}</span>
                </div>
              </div>
            </div>

            <div className="panel-section">
              <div className="panel-label">Assignment</div>
              <div className="person" style={{ marginBottom: 10 }}>
                <Avatar name={driver?.name ?? 'NA'} />
                <div style={{ minWidth: 0 }}>
                  <div className="person-name">{driver?.name ?? 'Unassigned'}</div>
                  <div className="person-sub">
                    {driver ? driver.phone : 'Pick a driver below'}
                  </div>
                </div>
              </div>
              <div className="field" style={{ marginBottom: 8 }}>
                <label htmlFor="driver-select">Driver</label>
                <select
                  id="driver-select"
                  className="select"
                  value={shipment.driverId ?? ''}
                  onChange={(event) =>
                    void actions.updateShipment(shipment.id, {
                      driverId: event.target.value || null,
                    })
                  }
                  disabled={busy}
                >
                  <option value="">Unassigned</option>
                  {data.drivers.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.status.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="vehicle-select">Vehicle</label>
                <select
                  id="vehicle-select"
                  className="select"
                  value={shipment.vehicleId ?? ''}
                  onChange={(event) =>
                    void actions.updateShipment(shipment.id, {
                      vehicleId: event.target.value || null,
                    })
                  }
                  disabled={busy}
                >
                  <option value="">Unassigned</option>
                  {data.vehicles.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.plate} · {item.kind}
                    </option>
                  ))}
                </select>
              </div>
              {vehicle && (
                <div className="tiny muted" style={{ marginTop: 8 }}>
                  Capacity {kg(vehicle.capacityKg)} · load at{' '}
                  {Math.round((shipment.weightKg / vehicle.capacityKg) * 100)}%
                </div>
              )}
            </div>

            <div className="panel-section">
              <div className="panel-label">Documents</div>
              <div className="doc-list">
                {docs.map((doc) => (
                  <div className={`doc${doc.ok ? '' : ' missing'}`} key={doc.name}>
                    <Icon name={doc.ok ? 'check' : 'alert'} size={13} className={doc.ok ? 'ok' : ''} />
                    <div style={{ minWidth: 0 }}>
                      <div>{doc.name}</div>
                      <div className="tiny muted">{doc.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel-section">
              <div className="panel-label">Record</div>
              <div className="kv">
                <span className="kv-k">Created</span>
                <span className="kv-v">{shortDate(shipment.createdAt.slice(0, 10))}</span>
              </div>
              <div className="kv">
                <span className="kv-k">Last update</span>
                <span className="kv-v">{relative(shipment.updatedAt)}</span>
              </div>
              <div className="kv">
                <span className="kv-k">Reference</span>
                <span className="kv-v mono">{shipment.ref}</span>
              </div>
            </div>

            <div className="panel-section" style={{ display: 'flex', gap: 8 }}>
              {shipment.status !== 'cancelled' && (
                <button
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => move('cancelled')}
                >
                  Cancel load
                </button>
              )}
              <button
                className="btn btn-sm btn-danger"
                style={{ marginLeft: 'auto' }}
                disabled={busy}
                onClick={async () => {
                  if (!confirm(`Delete ${shipment.ref}? This cannot be undone.`)) return
                  await actions.deleteShipment(shipment.id)
                  navigate('/shipments')
                }}
              >
                <Icon name="trash" size={13} /> Delete
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
