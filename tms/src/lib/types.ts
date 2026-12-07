export type ShipmentStatus =
  | 'booked'
  | 'picked_up'
  | 'in_transit'
  | 'customs'
  | 'delivered'
  | 'cancelled'

export type DriverStatus = 'available' | 'on_trip' | 'off_duty'
export type VehicleStatus = 'available' | 'in_use' | 'service'

export interface Customer {
  id: string
  name: string
  contact: string
  email: string
  phone: string
  city: string
}

export interface Driver {
  id: string
  name: string
  phone: string
  license: string
  status: DriverStatus
}

export interface Vehicle {
  id: string
  plate: string
  kind: string
  capacityKg: number
  status: VehicleStatus
}

export interface Shipment {
  id: string
  ref: string
  customerId: string
  driverId: string | null
  vehicleId: string | null
  origin: string
  destination: string
  pickupDate: string // YYYY-MM-DD
  deliveryDue: string // YYYY-MM-DD
  deliveredAt: string | null // ISO
  status: ShipmentStatus
  cargo: string
  weightKg: number
  price: number
  notes: string
  createdAt: string
  updatedAt: string
}

export interface ShipmentEvent {
  id: string
  shipmentId: string
  at: string
  status: ShipmentStatus | null
  title: string
  note: string
}

export interface Snapshot {
  customers: Customer[]
  drivers: Driver[]
  vehicles: Vehicle[]
  shipments: Shipment[]
  events: ShipmentEvent[]
}

/** Columns shown on the operations board, in movement order. */
export const BOARD_COLUMNS: { id: ShipmentStatus; label: string; hint: string }[] = [
  { id: 'booked', label: 'Booked', hint: 'Confirmed, not yet loaded' },
  { id: 'picked_up', label: 'Picked up', hint: 'Cargo with the driver' },
  { id: 'in_transit', label: 'In transit', hint: 'Moving between hubs' },
  { id: 'customs', label: 'At customs', hint: 'Awaiting clearance' },
  { id: 'delivered', label: 'Delivered', hint: 'Signed for' },
]

export const STATUS_LABEL: Record<ShipmentStatus, string> = {
  booked: 'Booked',
  picked_up: 'Picked up',
  in_transit: 'In transit',
  customs: 'At customs',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const ACTIVE_STATUSES: ShipmentStatus[] = [
  'booked',
  'picked_up',
  'in_transit',
  'customs',
]

export const STATUS_FLOW: ShipmentStatus[] = [
  'booked',
  'picked_up',
  'in_transit',
  'customs',
  'delivered',
]
