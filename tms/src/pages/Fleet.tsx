import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { ACTIVE_STATUSES } from '../lib/types'
import type { DriverStatus, VehicleStatus } from '../lib/types'
import { kg } from '../lib/format'
import { Icon } from '../components/Icon'
import { Avatar, EmptyState, KpiCard, StatusPill } from '../components/ui'

type Tab = 'drivers' | 'vehicles'

export function Fleet() {
  const { data, actions, busy } = useStore()
  const [tab, setTab] = useState<Tab>('drivers')

  const activeLoads = data.shipments.filter((s) => ACTIVE_STATUSES.includes(s.status))
  const driversOnTrip = data.drivers.filter((d) => d.status === 'on_trip').length
  const vehiclesInUse = data.vehicles.filter((v) => v.status === 'in_use').length
  const capacity = data.vehicles.reduce((sum, v) => sum + v.capacityKg, 0)
  const loadOnRoad = activeLoads.reduce((sum, s) => sum + s.weightKg, 0)

  const loadsFor = (predicate: (shipmentId: string) => boolean) =>
    activeLoads.filter((s) => predicate(s.id))

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Fleet</h1>
          <p className="page-lede">
            Driver and vehicle availability drives what you can promise a customer. Keep it current
            and the board stays honest.
          </p>
        </div>
      </div>

      <div className="kpis">
        <KpiCard
          label="Drivers on the road"
          value={`${driversOnTrip} / ${data.drivers.length}`}
          icon={<Icon name="users" size={13} />}
          foot={<span>{data.drivers.filter((d) => d.status === 'available').length} available</span>}
        />
        <KpiCard
          label="Vehicles in use"
          value={`${vehiclesInUse} / ${data.vehicles.length}`}
          icon={<Icon name="truck" size={13} />}
          foot={<span>{data.vehicles.filter((v) => v.status === 'service').length} in service</span>}
        />
        <KpiCard
          label="Weight on the road"
          value={kg(loadOnRoad)}
          icon={<Icon name="box" size={13} />}
          foot={<span>across {activeLoads.length} loads</span>}
        />
        <KpiCard
          label="Fleet capacity in use"
          value={`${capacity ? Math.round((loadOnRoad / capacity) * 100) : 0}%`}
          icon={<Icon name="route" size={13} />}
          foot={<span>{kg(capacity)} total capacity</span>}
        />
      </div>

      <section className="card">
        <div className="tabs">
          <button className={`tab${tab === 'drivers' ? ' on' : ''}`} onClick={() => setTab('drivers')}>
            Drivers <span className="muted">({data.drivers.length})</span>
          </button>
          <button className={`tab${tab === 'vehicles' ? ' on' : ''}`} onClick={() => setTab('vehicles')}>
            Vehicles <span className="muted">({data.vehicles.length})</span>
          </button>
        </div>

        {tab === 'drivers' ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Phone</th>
                  <th>Licence</th>
                  <th>Current load</th>
                  <th style={{ textAlign: 'right' }}>Delivered</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.drivers.map((driver) => {
                  const current = loadsFor((id) =>
                    data.shipments.some((s) => s.id === id && s.driverId === driver.id),
                  )[0]
                  const delivered = data.shipments.filter(
                    (s) => s.driverId === driver.id && s.status === 'delivered',
                  ).length
                  return (
                    <tr key={driver.id}>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                          <Avatar name={driver.name} />
                          <span className="cell-strong">{driver.name}</span>
                        </span>
                      </td>
                      <td className="mono">{driver.phone}</td>
                      <td className="mono muted">{driver.license}</td>
                      <td>
                        {current ? (
                          <Link to={`/shipments/${current.id}`} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                            <StatusPill status={current.status} plain />
                            <span style={{ fontSize: 12.5 }}>
                              {current.origin} → {current.destination}
                            </span>
                          </Link>
                        ) : (
                          <span className="muted">Idle</span>
                        )}
                      </td>
                      <td className="num" style={{ textAlign: 'right' }}>
                        {delivered}
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ height: 28, fontSize: 12 }}
                          value={driver.status}
                          disabled={busy}
                          onChange={(event) =>
                            void actions.setDriverStatus(driver.id, event.target.value as DriverStatus)
                          }
                          aria-label={`Status for ${driver.name}`}
                        >
                          <option value="available">Available</option>
                          <option value="on_trip">On trip</option>
                          <option value="off_duty">Off duty</option>
                        </select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Plate</th>
                  <th>Type</th>
                  <th style={{ textAlign: 'right' }}>Capacity</th>
                  <th>Current load</th>
                  <th style={{ textAlign: 'right' }}>Fill</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.vehicles.map((vehicle) => {
                  const current = loadsFor((id) =>
                    data.shipments.some((s) => s.id === id && s.vehicleId === vehicle.id),
                  )[0]
                  const fill = current ? Math.round((current.weightKg / vehicle.capacityKg) * 100) : 0
                  return (
                    <tr key={vehicle.id}>
                      <td>
                        <span className="chip" style={{ fontFamily: 'var(--mono)' }}>
                          {vehicle.plate}
                        </span>
                      </td>
                      <td>{vehicle.kind}</td>
                      <td className="num" style={{ textAlign: 'right' }}>
                        {kg(vehicle.capacityKg)}
                      </td>
                      <td>
                        {current ? (
                          <Link to={`/shipments/${current.id}`} style={{ fontSize: 12.5 }}>
                            {current.origin} → {current.destination}{' '}
                            <span className="mono muted">{current.ref}</span>
                          </Link>
                        ) : (
                          <span className="muted">Idle</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', minWidth: 88 }}>
                        {current ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                            <span className="progress" style={{ width: 46, marginTop: 0 }}>
                              <span
                                style={{
                                  width: `${Math.min(fill, 100)}%`,
                                  background: fill > 95 ? 'var(--warn)' : 'var(--info)',
                                }}
                              />
                            </span>
                            <span className="num">{fill}%</span>
                          </span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        <select
                          className="select"
                          style={{ height: 28, fontSize: 12 }}
                          value={vehicle.status}
                          disabled={busy}
                          onChange={(event) =>
                            void actions.setVehicleStatus(vehicle.id, event.target.value as VehicleStatus)
                          }
                          aria-label={`Status for ${vehicle.plate}`}
                        >
                          <option value="available">Available</option>
                          <option value="in_use">In use</option>
                          <option value="service">In service</option>
                        </select>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'drivers' && data.drivers.length === 0 && (
          <EmptyState title="No drivers yet" text="Drivers are added to the fleet from your Supabase table." />
        )}
      </section>
    </main>
  )
}
