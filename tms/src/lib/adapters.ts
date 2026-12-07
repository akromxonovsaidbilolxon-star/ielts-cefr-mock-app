import type {
  Customer,
  Driver,
  DriverStatus,
  Shipment,
  ShipmentEvent,
  ShipmentStatus,
  Snapshot,
  Vehicle,
  VehicleStatus,
} from './types'
import { buildSeed } from './seed'
import { isoDay, uid } from './format'
import { supabase, supabaseConfigured } from './supabase'

export type ShipmentDraft = {
  customerId: string
  driverId: string | null
  vehicleId: string | null
  origin: string
  destination: string
  pickupDate: string
  deliveryDue: string
  cargo: string
  weightKg: number
  price: number
  notes: string
}

export interface DataAdapter {
  mode: 'demo' | 'supabase'
  load(): Promise<Snapshot>
  createShipment(draft: ShipmentDraft): Promise<Shipment>
  updateShipment(id: string, patch: Partial<Shipment>): Promise<void>
  moveShipment(id: string, to: ShipmentStatus): Promise<void>
  deleteShipment(id: string): Promise<void>
  addNote(id: string, note: string): Promise<void>
  setDriverStatus(id: string, status: DriverStatus): Promise<void>
  setVehicleStatus(id: string, status: VehicleStatus): Promise<void>
  createCustomer(draft: Omit<Customer, 'id'>): Promise<Customer>
  resetDemo?(): Promise<void>
}

export const EVENT_TITLE: Record<ShipmentStatus, string> = {
  booked: 'Shipment booked',
  picked_up: 'Cargo picked up',
  in_transit: 'Departed origin',
  customs: 'Arrived at customs',
  delivered: 'Delivered',
  cancelled: 'Shipment cancelled',
}

const DEMO_KEY = 'manifest-tms-demo-v1'

const nextRef = (shipments: Shipment[]) => {
  const highest = shipments.reduce((max, s) => {
    const n = Number(s.ref.split('-').pop())
    return Number.isFinite(n) ? Math.max(max, n) : max
  }, 1040)
  return `MNF-26-${highest + 1}`
}

/* ------------------------------------------------------------------ */
/* Demo adapter — localStorage, seeded on first run                    */
/* ------------------------------------------------------------------ */

class LocalAdapter implements DataAdapter {
  mode = 'demo' as const
  private data: Snapshot

  constructor() {
    this.data = this.read()
  }

  private read(): Snapshot {
    try {
      const raw = localStorage.getItem(DEMO_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Snapshot
        if (parsed?.shipments?.length) return parsed
      }
    } catch (error) {
      console.warn('[manifest] demo data unreadable, reseeding:', error)
    }
    const seeded = buildSeed()
    this.write(seeded)
    return seeded
  }

  private write(data: Snapshot = this.data) {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(data))
    } catch {
      /* storage full or blocked — the session still works in memory */
    }
  }

  async load() {
    return structuredClone(this.data)
  }

  async createShipment(draft: ShipmentDraft) {
    const now = new Date().toISOString()
    const shipment: Shipment = {
      id: uid('shp'),
      ref: nextRef(this.data.shipments),
      ...draft,
      deliveredAt: null,
      status: 'booked',
      createdAt: now,
      updatedAt: now,
    }
    this.data.shipments.unshift(shipment)
    this.data.events.unshift({
      id: uid('evt'),
      shipmentId: shipment.id,
      at: now,
      status: 'booked',
      title: EVENT_TITLE.booked,
      note: 'Order confirmed and entered into the system.',
    })
    this.write()
    return shipment
  }

  async updateShipment(id: string, patch: Partial<Shipment>) {
    const shipment = this.data.shipments.find((s) => s.id === id)
    if (!shipment) throw new Error('Shipment not found')
    Object.assign(shipment, patch, { updatedAt: new Date().toISOString() })
    this.write()
  }

  async moveShipment(id: string, to: ShipmentStatus) {
    const shipment = this.data.shipments.find((s) => s.id === id)
    if (!shipment) throw new Error('Shipment not found')
    const now = new Date().toISOString()
    shipment.status = to
    shipment.updatedAt = now
    if (to === 'delivered') shipment.deliveredAt = now
    if (to !== 'delivered') shipment.deliveredAt = null
    this.data.events.unshift({
      id: uid('evt'),
      shipmentId: id,
      at: now,
      status: to,
      title: EVENT_TITLE[to],
      note: '',
    })
    this.write()
  }

  async deleteShipment(id: string) {
    this.data.shipments = this.data.shipments.filter((s) => s.id !== id)
    this.data.events = this.data.events.filter((e) => e.shipmentId !== id)
    this.write()
  }

  async addNote(id: string, note: string) {
    this.data.events.unshift({
      id: uid('evt'),
      shipmentId: id,
      at: new Date().toISOString(),
      status: null,
      title: 'Note added',
      note,
    })
    this.write()
  }

  async setDriverStatus(id: string, status: DriverStatus) {
    const driver = this.data.drivers.find((d) => d.id === id)
    if (driver) driver.status = status
    this.write()
  }

  async setVehicleStatus(id: string, status: VehicleStatus) {
    const vehicle = this.data.vehicles.find((v) => v.id === id)
    if (vehicle) vehicle.status = status
    this.write()
  }

  async createCustomer(draft: Omit<Customer, 'id'>) {
    const customer: Customer = { id: uid('cus'), ...draft }
    this.data.customers.push(customer)
    this.write()
    return customer
  }

  async resetDemo() {
    this.data = buildSeed()
    this.write()
  }
}

/* ------------------------------------------------------------------ */
/* Supabase adapter                                                    */
/* ------------------------------------------------------------------ */

type Row = Record<string, unknown>

const asShipment = (r: Row): Shipment => ({
  id: String(r.id),
  ref: String(r.ref),
  customerId: String(r.customer_id),
  driverId: r.driver_id ? String(r.driver_id) : null,
  vehicleId: r.vehicle_id ? String(r.vehicle_id) : null,
  origin: String(r.origin),
  destination: String(r.destination),
  pickupDate: String(r.pickup_date),
  deliveryDue: String(r.delivery_due),
  deliveredAt: r.delivered_at ? String(r.delivered_at) : null,
  status: r.status as ShipmentStatus,
  cargo: String(r.cargo ?? ''),
  weightKg: Number(r.weight_kg ?? 0),
  price: Number(r.price ?? 0),
  notes: String(r.notes ?? ''),
  createdAt: String(r.created_at),
  updatedAt: String(r.updated_at),
})

const asCustomer = (r: Row): Customer => ({
  id: String(r.id),
  name: String(r.name),
  contact: String(r.contact ?? ''),
  email: String(r.email ?? ''),
  phone: String(r.phone ?? ''),
  city: String(r.city ?? ''),
})

const asDriver = (r: Row): Driver => ({
  id: String(r.id),
  name: String(r.name),
  phone: String(r.phone ?? ''),
  license: String(r.license ?? ''),
  status: r.status as DriverStatus,
})

const asVehicle = (r: Row): Vehicle => ({
  id: String(r.id),
  plate: String(r.plate),
  kind: String(r.kind ?? ''),
  capacityKg: Number(r.capacity_kg ?? 0),
  status: r.status as VehicleStatus,
})

const asEvent = (r: Row): ShipmentEvent => ({
  id: String(r.id),
  shipmentId: String(r.shipment_id),
  at: String(r.at),
  status: (r.status as ShipmentStatus | null) ?? null,
  title: String(r.title),
  note: String(r.note ?? ''),
})

const shipmentPatch = (patch: Partial<Shipment>): Row => {
  const map: Record<string, string> = {
    customerId: 'customer_id',
    driverId: 'driver_id',
    vehicleId: 'vehicle_id',
    pickupDate: 'pickup_date',
    deliveryDue: 'delivery_due',
    deliveredAt: 'delivered_at',
    weightKg: 'weight_kg',
  }
  const out: Row = {}
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'updatedAt') continue
    out[map[key] ?? key] = value
  }
  out.updated_at = new Date().toISOString()
  return out
}

class SupabaseAdapter implements DataAdapter {
  mode = 'supabase' as const

  private client() {
    if (!supabase) throw new Error('Supabase is not configured')
    return supabase
  }

  private check<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
    if (result.error) throw new Error(`${what}: ${result.error.message}`)
    return (result.data ?? []) as T
  }

  async load(): Promise<Snapshot> {
    const db = this.client()
    const [customers, drivers, vehicles, shipments, events] = await Promise.all([
      db.from('customers').select('*').order('name'),
      db.from('drivers').select('*').order('name'),
      db.from('vehicles').select('*').order('plate'),
      db.from('shipments').select('*').order('created_at', { ascending: false }),
      db.from('shipment_events').select('*').order('at', { ascending: false }).limit(2000),
    ])

    return {
      customers: this.check<Row[]>(customers, 'customers').map(asCustomer),
      drivers: this.check<Row[]>(drivers, 'drivers').map(asDriver),
      vehicles: this.check<Row[]>(vehicles, 'vehicles').map(asVehicle),
      shipments: this.check<Row[]>(shipments, 'shipments').map(asShipment),
      events: this.check<Row[]>(events, 'shipment_events').map(asEvent),
    }
  }

  async createShipment(draft: ShipmentDraft) {
    const db = this.client()
    const { data: existing } = await db.from('shipments').select('ref')
    const ref = nextRef(((existing ?? []) as Row[]).map((r) => ({ ref: String(r.ref) }) as Shipment))

    const { data, error } = await db
      .from('shipments')
      .insert({
        ref,
        customer_id: draft.customerId,
        driver_id: draft.driverId,
        vehicle_id: draft.vehicleId,
        origin: draft.origin,
        destination: draft.destination,
        pickup_date: draft.pickupDate,
        delivery_due: draft.deliveryDue,
        status: 'booked',
        cargo: draft.cargo,
        weight_kg: draft.weightKg,
        price: draft.price,
        notes: draft.notes,
      })
      .select()
      .single()

    if (error) throw new Error(error.message)
    const shipment = asShipment(data as Row)
    await this.addEvent(shipment.id, 'booked', EVENT_TITLE.booked, '')
    return shipment
  }

  async updateShipment(id: string, patch: Partial<Shipment>) {
    const { error } = await this.client()
      .from('shipments')
      .update(shipmentPatch(patch))
      .eq('id', id)
    if (error) throw new Error(error.message)
  }

  async moveShipment(id: string, to: ShipmentStatus) {
    const now = new Date().toISOString()
    const patch: Row = { status: to, updated_at: now, delivered_at: to === 'delivered' ? now : null }
    const { error } = await this.client().from('shipments').update(patch).eq('id', id)
    if (error) throw new Error(error.message)
    await this.addEvent(id, to, EVENT_TITLE[to], '')
  }

  async deleteShipment(id: string) {
    const { error } = await this.client().from('shipments').delete().eq('id', id)
    if (error) throw new Error(error.message)
  }

  async addNote(id: string, note: string) {
    await this.addEvent(id, null, 'Note added', note)
  }

  private async addEvent(
    shipmentId: string,
    status: ShipmentStatus | null,
    title: string,
    note: string,
  ) {
    const { error } = await this.client().from('shipment_events').insert({
      shipment_id: shipmentId,
      status,
      title,
      note,
      at: new Date().toISOString(),
    })
    if (error) throw new Error(error.message)
  }

  async setDriverStatus(id: string, status: DriverStatus) {
    const { error } = await this.client().from('drivers').update({ status }).eq('id', id)
    if (error) throw new Error(error.message)
  }

  async setVehicleStatus(id: string, status: VehicleStatus) {
    const { error } = await this.client().from('vehicles').update({ status }).eq('id', id)
    if (error) throw new Error(error.message)
  }

  async createCustomer(draft: Omit<Customer, 'id'>) {
    const { data, error } = await this.client().from('customers').insert(draft).select().single()
    if (error) throw new Error(error.message)
    return asCustomer(data as Row)
  }
}

export const createAdapter = (): DataAdapter =>
  supabaseConfigured ? new SupabaseAdapter() : new LocalAdapter()

export const demoDateRange = () => ({ from: isoDay(-30), to: isoDay(0) })
