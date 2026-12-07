import { Link } from 'react-router-dom'
import { useStore, useLookups } from '../lib/store'
import { ACTIVE_STATUSES, BOARD_COLUMNS, STATUS_LABEL } from '../lib/types'
import type { ShipmentStatus } from '../lib/types'
import {
  compactMoney,
  isoDay,
  kg,
  money,
  relative,
  shortDate,
  daysBetween,
  isLate,
} from '../lib/format'
import { Icon } from '../components/Icon'
import { Avatar, EmptyState, KpiCard, Route, STATUS_COLOR, StatusPill } from '../components/ui'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function Dashboard() {
  const { data, mode } = useStore()
  const { customers, drivers, vehicles } = useLookups()

  const active = data.shipments.filter((s) => ACTIVE_STATUSES.includes(s.status))
  const delivered = data.shipments.filter((s) => s.status === 'delivered')

  const now = Date.now()
  const thirtyDaysAgo = now - 30 * 86_400_000
  const sixtyDaysAgo = now - 60 * 86_400_000

  const deliveredRecent = delivered.filter(
    (s) => s.deliveredAt && new Date(s.deliveredAt).getTime() >= thirtyDaysAgo,
  )
  const deliveredPrevious = delivered.filter(
    (s) =>
      s.deliveredAt &&
      new Date(s.deliveredAt).getTime() >= sixtyDaysAgo &&
      new Date(s.deliveredAt).getTime() < thirtyDaysAgo,
  )

  const onTimeRate = (list: typeof delivered) => {
    if (!list.length) return 0
    const onTime = list.filter(
      (s) => s.deliveredAt && new Date(s.deliveredAt).getTime() <= new Date(s.deliveryDue + 'T23:59:59').getTime(),
    ).length
    return (onTime / list.length) * 100
  }

  const onTime = onTimeRate(deliveredRecent)
  const onTimePrev = onTimeRate(deliveredPrevious)
  const onTimeDelta = onTime - onTimePrev

  const revenue = deliveredRecent.reduce((sum, s) => sum + s.price, 0)

  const lateShipments = active.filter((s) => isLate(s.deliveryDue))
  const atRisk = active.filter((s) => {
    const days = daysBetween(isoDay(0), s.deliveryDue)
    return days >= 0 && days <= 1
  })
  const unassigned = active.filter((s) => !s.driverId || !s.vehicleId)

  const inMotion = [...data.shipments]
    .filter((s) => s.status === 'in_transit' || s.status === 'customs' || s.status === 'picked_up')
    .sort((a, b) => a.deliveryDue.localeCompare(b.deliveryDue))
    .slice(0, 6)

  const statusMix = (['booked', 'picked_up', 'in_transit', 'customs', 'delivered'] as ShipmentStatus[]).map(
    (status) => ({
      status,
      count: data.shipments.filter((s) => s.status === status).length,
    }),
  )
  const maxMix = Math.max(1, ...statusMix.map((row) => row.count))

  const activity = [...data.events]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6)

  const topCustomers = data.customers
    .map((customer) => {
      const rows = data.shipments.filter((s) => s.customerId === customer.id)
      return {
        customer,
        count: rows.length,
        revenue: rows.reduce((sum, s) => sum + s.price, 0),
        active: rows.filter((s) => ACTIVE_STATUSES.includes(s.status)).length,
      }
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 4)
  const maxRevenue = Math.max(1, ...topCustomers.map((row) => row.revenue))

  const fleetOnRoad = new Set(active.map((s) => s.vehicleId).filter(Boolean)).size

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Operations overview</h1>
          <p className="page-lede">
            {active.length} loads moving across {new Set(active.map((s) => s.destination)).size} destinations.
            {lateShipments.length > 0
              ? ` ${lateShipments.length} past the promised date and need a call.`
              : ' Nothing past the promised date.'}
          </p>
        </div>
        <div className="filters">
          <span className="chip">
            <Icon name="clock" size={13} /> Updated {new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <Link className="btn" to="/shipments">
            Open board <Icon name="arrow-right" size={14} />
          </Link>
        </div>
      </div>

      <div className="kpis">
        <KpiCard
          label="Active shipments"
          value={String(active.length)}
          icon={<Icon name="truck" size={13} />}
          foot={
            <>
              <span>{data.shipments.filter((s) => s.status === 'customs').length} at customs</span>
              <span className="muted">·</span>
              <span>{unassigned.length} unassigned</span>
            </>
          }
        />
        <KpiCard
          label="On-time delivery · 30d"
          value={`${onTime.toFixed(0)}%`}
          icon={<Icon name="clock" size={13} />}
          delta={{
            value: `${Math.abs(onTimeDelta).toFixed(0)} pts`,
            direction: onTimeDelta >= 0 ? 'up' : 'down',
          }}
          foot={<span>vs previous 30 days</span>}
        />
        <KpiCard
          label="Revenue delivered · 30d"
          value={compactMoney(revenue)}
          icon={<Icon name="box" size={13} />}
          foot={<span>{deliveredRecent.length} shipments settled</span>}
        />
        <KpiCard
          label="Late or at risk"
          value={String(lateShipments.length + atRisk.length)}
          icon={<Icon name="alert" size={13} />}
          foot={
            <span>
              {lateShipments.length} late · {atRisk.length} due within 24h
            </span>
          }
        />
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <div className="card-title">Moving right now</div>
              <div className="card-sub">Ordered by promised delivery date</div>
            </div>
            <div style={{ marginLeft: 'auto' }} className="chip">
              <Icon name="truck" size={13} /> {fleetOnRoad} vehicles on the road
            </div>
          </div>

          {inMotion.length === 0 ? (
            <EmptyState title="Nothing on the road" text="Booked loads will appear here once picked up." />
          ) : (
            <div className="move-list">
              {inMotion.map((shipment) => {
                const start = new Date(shipment.pickupDate + 'T00:00:00').getTime()
                const end = new Date(shipment.deliveryDue + 'T23:59:59').getTime()
                const percent = clamp(((now - start) / Math.max(1, end - start)) * 100, 4, 100)
                const late = isLate(shipment.deliveryDue)
                return (
                  <Link key={shipment.id} to={`/shipments/${shipment.id}`} className="move-row">
                    <div>
                      <span className="ship-ref">{shipment.ref.replace('MNF-26-', '#')}</span>
                      <div className="tiny muted">{kg(shipment.weightKg)}</div>
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <Route from={shipment.origin} to={shipment.destination} />
                      <div className="route-meta">
                        <span>{customers.get(shipment.customerId)?.name ?? 'Unknown customer'}</span>
                        <span>·</span>
                        <span>{drivers.get(shipment.driverId ?? '')?.name ?? 'No driver'}</span>
                      </div>
                      <div className="progress">
                        <span
                          style={{
                            width: `${percent}%`,
                            background: late ? 'var(--danger)' : undefined,
                          }}
                        />
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <StatusPill status={shipment.status} />
                      <div className={`chip${late ? ' late' : ''}`} style={{ marginTop: 6 }}>
                        {late ? 'late · ' : 'due '}
                        {shortDate(shipment.deliveryDue)}
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </section>

        <div className="stack">
          <section className="card">
            <div className="card-head">
              <div className="card-title">Status mix</div>
              <div className="card-sub" style={{ marginLeft: 'auto' }}>
                {data.shipments.length} total
              </div>
            </div>
            <div className="card-body" style={{ paddingTop: 6 }}>
              {statusMix.map((row) => (
                <div className="mix-row" key={row.status}>
                  <span className="mix-label">{STATUS_LABEL[row.status]}</span>
                  <div className="mix-track">
                    <div
                      className="mix-fill"
                      style={{
                        width: `${(row.count / maxMix) * 100}%`,
                        background: STATUS_COLOR[row.status],
                      }}
                    />
                  </div>
                  <span className="mix-count">{row.count}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-title">Needs attention</div>
              <span className="pill pill-customs" style={{ marginLeft: 'auto' }}>
                {lateShipments.length + unassigned.length} items
              </span>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {[...lateShipments, ...unassigned.filter((s) => !lateShipments.includes(s))]
                .slice(0, 4)
                .map((shipment) => (
                  <Link
                    key={shipment.id}
                    to={`/shipments/${shipment.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 16px',
                      borderBottom: '1px solid #f0f2f4',
                    }}
                  >
                    <Icon
                      name={isLate(shipment.deliveryDue) ? 'alert' : 'users'}
                      size={15}
                      style={{ color: isLate(shipment.deliveryDue) ? 'var(--danger)' : 'var(--warn)' }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="cell-strong" style={{ fontSize: 12.5 }}>
                        {shipment.origin} → {shipment.destination}
                      </div>
                      <div className="cell-sub">
                        {isLate(shipment.deliveryDue)
                          ? `Was due ${shortDate(shipment.deliveryDue)}`
                          : 'No driver or vehicle assigned'}
                      </div>
                    </div>
                    <Icon name="chevron-right" size={14} style={{ color: '#b6bec8' }} />
                  </Link>
                ))}
              {lateShipments.length + unassigned.length === 0 && (
                <EmptyState title="All clear" text="Every active load has a driver and is inside its window." />
              )}
            </div>
          </section>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card">
          <div className="card-head">
            <div className="card-title">Recent activity</div>
            <Link className="btn btn-sm btn-ghost" to="/shipments" style={{ marginLeft: 'auto' }}>
              View board
            </Link>
          </div>
          <div className="feed">
            {activity.map((event) => {
              const shipment = data.shipments.find((s) => s.id === event.shipmentId)
              return (
                <div className="feed-item" key={event.id}>
                  <div className="feed-dot">
                    <Icon
                      name={
                        event.status === 'delivered'
                          ? 'check'
                          : event.status === null
                            ? 'note'
                            : event.status === 'customs'
                              ? 'alert'
                              : 'truck'
                      }
                      size={12}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div className="feed-title">
                      {event.title}{' '}
                      {shipment && (
                        <Link to={`/shipments/${shipment.id}`} className="muted mono">
                          {shipment.ref}
                        </Link>
                      )}
                    </div>
                    {event.note && <div className="feed-note">{event.note}</div>}
                    <div className="feed-time">
                      {relative(event.at)} · {new Date(event.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <div className="card-title">Top customers</div>
            <Link className="btn btn-sm btn-ghost" to="/customers" style={{ marginLeft: 'auto' }}>
              All customers
            </Link>
          </div>
          <div className="card-body">
            {topCustomers.map((row) => (
              <div key={row.customer.id} style={{ padding: '5px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Avatar name={row.customer.name} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 550 }}>{row.customer.name}</div>
                    <div className="tiny muted">
                      {row.count} shipments · {row.active} active
                    </div>
                  </div>
                  <span className="num">{money(row.revenue)}</span>
                </div>
                <div className="progress" style={{ marginTop: 6 }}>
                  <span style={{ width: `${(row.revenue / maxRevenue) * 100}%`, background: '#b9c4d2' }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <p className="tiny muted" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Icon name="database" size={13} />
        {data.drivers.length} drivers · {vehicles.size} vehicles · {BOARD_COLUMNS.length} board stages ·
        data lives in {mode === 'supabase' ? 'Supabase' : 'this browser'}
      </p>
    </main>
  )
}
