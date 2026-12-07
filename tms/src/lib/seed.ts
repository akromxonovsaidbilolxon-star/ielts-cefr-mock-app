import type {
  Customer,
  Driver,
  Shipment,
  ShipmentEvent,
  ShipmentStatus,
  Snapshot,
  Vehicle,
} from './types'
import { isoDay, uid } from './format'

const customers: Customer[] = [
  {
    id: 'cus_01',
    name: 'Navoiy Textile Export',
    contact: 'Kamola Rasulova',
    email: 'kamola@navoiytextile.uz',
    phone: '+998 79 226 41 08',
    city: 'Navoiy',
  },
  {
    id: 'cus_02',
    name: 'Silk Road Agro',
    contact: 'Timur Saidov',
    email: 'timur@silkroadagro.uz',
    phone: '+998 71 200 55 12',
    city: 'Tashkent',
  },
  {
    id: 'cus_03',
    name: 'Bektemir Steel Works',
    contact: 'Oleg Ivanov',
    email: 'o.ivanov@bektemirsteel.uz',
    phone: '+998 71 289 90 23',
    city: 'Tashkent',
  },
  {
    id: 'cus_04',
    name: 'Fergana Fruit Co.',
    contact: 'Nodira Yuldasheva',
    email: 'export@ferganafruit.uz',
    phone: '+998 73 244 18 77',
    city: 'Fergana',
  },
  {
    id: 'cus_05',
    name: 'Almaty Trade House',
    contact: 'Aigerim Bekova',
    email: 'logistics@almatytrade.kz',
    phone: '+7 727 313 44 90',
    city: 'Almaty',
  },
  {
    id: 'cus_06',
    name: 'Samarkand Ceramics',
    contact: 'Bekzod Murodov',
    email: 'bekzod@samceramics.uz',
    phone: '+998 66 233 07 41',
    city: 'Samarkand',
  },
  {
    id: 'cus_07',
    name: 'Tashkent Auto Parts',
    contact: 'Dilshod Karimov',
    email: 'supply@tashauto.uz',
    phone: '+998 71 244 63 19',
    city: 'Tashkent',
  },
  {
    id: 'cus_08',
    name: 'Aral Pharma Distribution',
    contact: 'Gulnora Ismoilova',
    email: 'g.ismoilova@aralpharma.uz',
    phone: '+998 61 222 84 30',
    city: 'Nukus',
  },
]

const drivers: Driver[] = [
  { id: 'drv_01', name: 'Sardor Karimov', phone: '+998 90 123 44 51', license: 'UZ-AK-884120', status: 'on_trip' },
  { id: 'drv_02', name: 'Rustam Yoʻldoshev', phone: '+998 93 771 20 09', license: 'UZ-BK-119344', status: 'on_trip' },
  { id: 'drv_03', name: 'Bekzod Tursunov', phone: '+998 94 508 66 12', license: 'UZ-CK-552071', status: 'available' },
  { id: 'drv_04', name: 'Aziz Nazarov', phone: '+998 97 330 88 74', license: 'UZ-DK-730915', status: 'on_trip' },
  { id: 'drv_05', name: 'Jasur Qodirov', phone: '+998 88 902 31 46', license: 'UZ-EK-208443', status: 'available' },
  { id: 'drv_06', name: 'Dilshod Ergashev', phone: '+998 91 664 27 83', license: 'UZ-FK-991206', status: 'off_duty' },
]

const vehicles: Vehicle[] = [
  { id: 'veh_01', plate: '01 A 245 KA', kind: 'Curtainsider 20t', capacityKg: 20000, status: 'in_use' },
  { id: 'veh_02', plate: '01 B 781 MA', kind: 'Refrigerated 18t', capacityKg: 18000, status: 'in_use' },
  { id: 'veh_03', plate: '10 C 340 DA', kind: 'Flatbed 22t', capacityKg: 22000, status: 'in_use' },
  { id: 'veh_04', plate: '30 D 117 BA', kind: 'Box truck 8t', capacityKg: 8000, status: 'in_use' },
  { id: 'veh_05', plate: '01 E 502 AA', kind: 'Curtainsider 20t', capacityKg: 20000, status: 'available' },
  { id: 'veh_06', plate: '20 F 908 EA', kind: 'Tanker 24t', capacityKg: 24000, status: 'service' },
]

type Row = {
  c: number
  d: number | null
  v: number | null
  from: string
  to: string
  pickup: number
  due: number
  status: ShipmentStatus
  cargo: string
  weight: number
  price: number
  notes?: string
}

const rows: Row[] = [
  // In transit — the operational heart of the board
  { c: 0, d: 0, v: 0, from: 'Navoiy', to: 'Tashkent', pickup: -1, due: 1, status: 'in_transit', cargo: 'Cotton yarn, 18 pallets', weight: 17400, price: 1450, notes: 'Tarpaulin required. Loading dock B at origin.' },
  { c: 4, d: 1, v: 2, from: 'Tashkent', to: 'Almaty', pickup: -2, due: 0, status: 'in_transit', cargo: 'Ceramic tiles, 640 m²', weight: 12800, price: 2100, notes: 'Border queue at Gisht Kuprik reported at 4h.' },
  { c: 2, d: 3, v: 0, from: 'Tashkent', to: 'Samarkand', pickup: -1, due: 1, status: 'in_transit', cargo: 'Steel rebar coils', weight: 19500, price: 980 },
  { c: 3, d: 2, v: 1, from: 'Fergana', to: 'Tashkent', pickup: 0, due: 1, status: 'in_transit', cargo: 'Fresh apricots, 900 crates', weight: 9200, price: 1680, notes: 'Reefer at +2 °C. Temperature log must be signed on arrival.' },
  { c: 7, d: 4, v: 3, from: 'Nukus', to: 'Tashkent', pickup: -2, due: -1, status: 'in_transit', cargo: 'Pharmaceuticals, cold chain', weight: 3400, price: 2450, notes: 'Late — driver stopped 6h for a tyre change near Zarafshan.' },
  { c: 1, d: 0, v: 4, from: 'Tashkent', to: 'Bukhara', pickup: 0, due: 2, status: 'in_transit', cargo: 'Wheat flour, 22 t bulk', weight: 22000, price: 1320 },
  { c: 5, d: 3, v: 2, from: 'Samarkand', to: 'Tashkent', pickup: -1, due: 1, status: 'in_transit', cargo: 'Glazed tableware, 38 pallets', weight: 8600, price: 890, notes: 'Fragile. Two pallets already cracked at origin — photographed.' },

  // At customs
  { c: 4, d: 1, v: 1, from: 'Tashkent', to: 'Bishkek', pickup: -3, due: 1, status: 'customs', cargo: 'Dried fruit, 15 t', weight: 15000, price: 1870, notes: 'Broker: Asia Trans. Certificate of origin pending.' },
  { c: 2, d: 5, v: 0, from: 'Tashkent', to: 'Kashgar', pickup: -4, due: 2, status: 'customs', cargo: 'Copper pipe fittings', weight: 16200, price: 4300, notes: 'Chinese customs requested invoice correction.' },
  { c: 0, d: 4, v: 2, from: 'Navoiy', to: 'Istanbul', pickup: -6, due: 2, status: 'customs', cargo: 'Cotton fabric, 44 rolls', weight: 11600, price: 5200, notes: 'Waiting on TIR carnet stamp at Poti.' },

  // Picked up
  { c: 3, d: 2, v: 1, from: 'Fergana', to: 'Andijan', pickup: 0, due: 1, status: 'picked_up', cargo: 'Cherries, 480 crates', weight: 5100, price: 640 },
  { c: 6, d: 0, v: 3, from: 'Tashkent', to: 'Navoiy', pickup: 0, due: 1, status: 'picked_up', cargo: 'Brake discs, 6 pallets', weight: 4300, price: 520 },
  { c: 1, d: 3, v: 4, from: 'Tashkent', to: 'Termez', pickup: -1, due: 1, status: 'picked_up', cargo: 'Packaged sunflower oil', weight: 17800, price: 1590, notes: 'Driver picking up paperwork at office at 08:00.' },
  { c: 5, d: 4, v: 2, from: 'Samarkand', to: 'Bukhara', pickup: 0, due: 2, status: 'picked_up', cargo: 'Sanitary ware, 22 pallets', weight: 11800, price: 870 },

  // Booked
  { c: 0, d: null, v: null, from: 'Navoiy', to: 'Samarkand', pickup: 1, due: 3, status: 'booked', cargo: 'Cotton yarn, 16 pallets', weight: 15800, price: 1150 },
  { c: 7, d: null, v: null, from: 'Nukus', to: 'Tashkent', pickup: 2, due: 4, status: 'booked', cargo: 'Vaccines, 2–8 °C', weight: 2100, price: 3100, notes: 'Reefer mandatory. Validator must be calibrated.' },
  { c: 2, d: null, v: null, from: 'Tashkent', to: 'Almaty', pickup: 2, due: 5, status: 'booked', cargo: 'Steel profiles, 20 t', weight: 20000, price: 2350 },
  { c: 4, d: null, v: null, from: 'Tashkent', to: 'Moscow', pickup: 3, due: 9, status: 'booked', cargo: 'Textile machinery parts', weight: 9400, price: 6100, notes: 'Quote accepted 14 Nov. Awaiting driver assignment.' },
  { c: 3, d: null, v: null, from: 'Fergana', to: 'Tashkent', pickup: 1, due: 2, status: 'booked', cargo: 'Dried apricots, 12 t', weight: 12000, price: 1490 },
  { c: 6, d: null, v: null, from: 'Tashkent', to: 'Andijan', pickup: 1, due: 2, status: 'booked', cargo: 'Engine oil, 240 drums', weight: 19200, price: 1720 },

  // Delivered — the last 30 days, mix of on-time and late
  { c: 1, d: 2, v: 0, from: 'Tashkent', to: 'Samarkand', pickup: -3, due: -2, status: 'delivered', cargo: 'Wheat flour, 22 t bulk', weight: 22000, price: 1290 },
  { c: 0, d: 0, v: 4, from: 'Navoiy', to: 'Tashkent', pickup: -5, due: -4, status: 'delivered', cargo: 'Cotton yarn, 18 pallets', weight: 17400, price: 1450 },
  { c: 4, d: 1, v: 2, from: 'Tashkent', to: 'Almaty', pickup: -8, due: -6, status: 'delivered', cargo: 'Ceramic tiles, 640 m²', weight: 12800, price: 2100, notes: 'Delivered 1 day late — border queue.' },
  { c: 3, d: 3, v: 1, from: 'Fergana', to: 'Tashkent', pickup: -7, due: -6, status: 'delivered', cargo: 'Fresh grapes, 700 crates', weight: 7800, price: 1350 },
  { c: 2, d: 5, v: 3, from: 'Tashkent', to: 'Navoiy', pickup: -10, due: -9, status: 'delivered', cargo: 'Steel rebar coils', weight: 19500, price: 980 },
  { c: 5, d: 4, v: 0, from: 'Samarkand', to: 'Bukhara', pickup: -12, due: -10, status: 'delivered', cargo: 'Glazed tableware, 38 pallets', weight: 8600, price: 890 },
  { c: 6, d: 2, v: 3, from: 'Tashkent', to: 'Termez', pickup: -14, due: -13, status: 'delivered', cargo: 'Brake discs, 6 pallets', weight: 4300, price: 610 },
  { c: 7, d: 1, v: 1, from: 'Nukus', to: 'Tashkent', pickup: -16, due: -14, status: 'delivered', cargo: 'Pharmaceuticals, cold chain', weight: 3400, price: 2450 },
  { c: 1, d: 3, v: 0, from: 'Tashkent', to: 'Bukhara', pickup: -18, due: -17, status: 'delivered', cargo: 'Packaged sunflower oil', weight: 17800, price: 1590 },
  { c: 4, d: 0, v: 2, from: 'Tashkent', to: 'Bishkek', pickup: -20, due: -18, status: 'delivered', cargo: 'Dried fruit, 15 t', weight: 15000, price: 1870 },
  { c: 0, d: 4, v: 4, from: 'Navoiy', to: 'Istanbul', pickup: -24, due: -18, status: 'delivered', cargo: 'Cotton fabric, 44 rolls', weight: 11600, price: 5200, notes: 'Delivered 2 days late — Poti customs.' },
  { c: 3, d: 2, v: 1, from: 'Fergana', to: 'Tashkent', pickup: -22, due: -21, status: 'delivered', cargo: 'Cherries, 480 crates', weight: 5100, price: 640 },
  { c: 2, d: 5, v: 3, from: 'Tashkent', to: 'Samarkand', pickup: -26, due: -25, status: 'delivered', cargo: 'Copper pipe fittings', weight: 16200, price: 1180 },
  { c: 5, d: 1, v: 0, from: 'Samarkand', to: 'Tashkent', pickup: -28, due: -27, status: 'delivered', cargo: 'Sanitary ware, 22 pallets', weight: 11800, price: 870 },
  { c: 6, d: 3, v: 4, from: 'Tashkent', to: 'Andijan', pickup: -30, due: -29, status: 'delivered', cargo: 'Engine oil, 240 drums', weight: 19200, price: 1720 },
  { c: 1, d: 0, v: 2, from: 'Tashkent', to: 'Moscow', pickup: -34, due: -27, status: 'delivered', cargo: 'Textile machinery parts', weight: 9400, price: 6100, notes: 'Delivered 1 day late — driver rest period.' },
  { c: 7, d: 4, v: 1, from: 'Nukus', to: 'Samarkand', pickup: -36, due: -34, status: 'delivered', cargo: 'Vaccines, 2–8 °C', weight: 2100, price: 3100 },

  // Cancelled
  { c: 2, d: null, v: null, from: 'Tashkent', to: 'Kashgar', pickup: -9, due: -4, status: 'cancelled', cargo: 'Steel profiles, 20 t', weight: 20000, price: 2600, notes: 'Customer postponed shipment to Q1.' },
  { c: 4, d: null, v: null, from: 'Tashkent', to: 'Dushanbe', pickup: -15, due: -11, status: 'cancelled', cargo: 'Dried fruit, 8 t', weight: 8000, price: 1120, notes: 'Cancelled — permit for Dushanbe route expired.' },
]

const EVENT_COPY: Record<ShipmentStatus, { title: string; note: string }> = {
  booked: { title: 'Shipment booked', note: 'Order confirmed and entered into the system.' },
  picked_up: { title: 'Cargo picked up', note: 'Driver confirmed loading at origin warehouse.' },
  in_transit: { title: 'Departed origin', note: 'Vehicle left the loading point, GPS active.' },
  customs: { title: 'Arrived at customs', note: 'Documents handed to broker for clearance.' },
  delivered: { title: 'Delivered', note: 'Recipient signed the delivery note.' },
  cancelled: { title: 'Shipment cancelled', note: 'Cancelled by the customer.' },
}

const ORDER: ShipmentStatus[] = ['booked', 'picked_up', 'in_transit', 'customs', 'delivered']

export function buildSeed(): Snapshot {
  const shipments: Shipment[] = []
  const events: ShipmentEvent[] = []

  rows.forEach((row, index) => {
    const id = `shp_${String(index + 1).padStart(3, '0')}`
    const ref = `MNF-26-${String(1041 + index)}`
    const createdAt = new Date(
      new Date(isoDay(row.pickup) + 'T08:15:00').getTime() - 2 * 86_400_000,
    ).toISOString()

    const reached: ShipmentStatus[] =
      row.status === 'cancelled' ? ['booked'] : ORDER.slice(0, ORDER.indexOf(row.status) + 1)
    let last = row.status === 'delivered' ? isoDay(row.due) : isoDay(row.pickup)

    reached.forEach((status, step) => {
      const at = new Date(
        new Date(createdAt).getTime() + step * 11 * 3_600_000 + step * 2 * 86_400_000,
      ).toISOString()
      if (step > 0) last = at.slice(0, 10)
      const copy = EVENT_COPY[status]
      events.push({
        id: uid('evt'),
        shipmentId: id,
        at,
        status,
        title: copy.title,
        note: copy.note,
      })
    })

    if (row.status === 'cancelled') {
      events.push({
        id: uid('evt'),
        shipmentId: id,
        at: new Date(new Date(createdAt).getTime() + 10 * 3_600_000).toISOString(),
        status: 'cancelled',
        title: 'Shipment cancelled',
        note: row.notes ?? 'Cancelled by the customer.',
      })
    }

    // A handful of delivered shipments arrived late, so the on-time KPI is honest.
    const lateDays = row.status === 'delivered' && index % 7 === 3 ? 1 + (index % 2) : 0
    const deliveredAt =
      row.status === 'delivered'
        ? new Date(
            new Date(isoDay(row.due) + 'T16:40:00').getTime() + lateDays * 86_400_000,
          ).toISOString()
        : null

    if (deliveredAt) {
      const deliveredEvent = events.filter((e) => e.shipmentId === id).pop()
      if (deliveredEvent) deliveredEvent.at = deliveredAt
    }

    shipments.push({
      id,
      ref,
      customerId: customers[row.c].id,
      driverId: row.d === null ? null : drivers[row.d].id,
      vehicleId: row.v === null ? null : vehicles[row.v].id,
      origin: row.from,
      destination: row.to,
      pickupDate: isoDay(row.pickup),
      deliveryDue: isoDay(row.due),
      deliveredAt,
      status: row.status,
      cargo: row.cargo,
      weightKg: row.weight,
      price: row.price,
      notes: row.notes ?? '',
      createdAt,
      updatedAt: new Date(
        Math.max(
          new Date(last).getTime(),
          new Date(createdAt).getTime(),
          deliveredAt ? new Date(deliveredAt).getTime() : 0,
        ),
      ).toISOString(),
    })
  })

  return { customers, drivers, vehicles, shipments, events }
}
