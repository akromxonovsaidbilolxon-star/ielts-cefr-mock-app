import { useState, type FormEvent } from 'react'
import { useStore } from '../lib/store'
import type { Shipment } from '../lib/types'
import { isoDay } from '../lib/format'
import { Dialog, Field } from './ui'

interface Props {
  onClose: () => void
  onCreated?: (shipment: Shipment) => void
}

type Errors = Partial<Record<string, string>>

export function NewShipmentDialog({ onClose, onCreated }: Props) {
  const { data, actions } = useStore()
  const availableDrivers = data.drivers.filter((d) => d.status !== 'off_duty')
  const availableVehicles = data.vehicles.filter((v) => v.status !== 'service')

  const [form, setForm] = useState({
    customerId: data.customers[0]?.id ?? '',
    cargo: '',
    origin: '',
    destination: '',
    pickupDate: isoDay(1),
    deliveryDue: isoDay(3),
    weightKg: '12000',
    price: '1500',
    driverId: '',
    vehicleId: '',
    notes: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [submitting, setSubmitting] = useState(false)

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((previous) => ({ ...previous, [key]: value }))

  const validate = () => {
    const next: Errors = {}
    if (!form.customerId) next.customerId = 'Choose a customer.'
    if (!form.cargo.trim()) next.cargo = 'Describe the cargo.'
    if (!form.origin.trim()) next.origin = 'Origin is required.'
    if (!form.destination.trim()) next.destination = 'Destination is required.'
    if (form.origin.trim().toLowerCase() === form.destination.trim().toLowerCase())
      next.destination = 'Destination must differ from origin.'
    if (!form.pickupDate) next.pickupDate = 'Pickup date is required.'
    if (!form.deliveryDue) next.deliveryDue = 'Delivery date is required.'
    if (form.pickupDate && form.deliveryDue && form.deliveryDue < form.pickupDate)
      next.deliveryDue = 'Delivery cannot be before pickup.'
    const weight = Number(form.weightKg)
    if (!Number.isFinite(weight) || weight <= 0) next.weightKg = 'Enter a weight in kg.'
    const price = Number(form.price)
    if (!Number.isFinite(price) || price < 0) next.price = 'Enter a price.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    const created = await actions.createShipment({
      customerId: form.customerId,
      driverId: form.driverId || null,
      vehicleId: form.vehicleId || null,
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      pickupDate: form.pickupDate,
      deliveryDue: form.deliveryDue,
      cargo: form.cargo.trim(),
      weightKg: Number(form.weightKg),
      price: Number(form.price),
      notes: form.notes.trim(),
    })
    setSubmitting(false)
    if (created) {
      onCreated?.(created)
      onClose()
    }
  }

  return (
    <Dialog
      title="New shipment"
      subtitle="A reference number is assigned automatically. Driver and vehicle can be set later."
      onClose={onClose}
      maxWidth={680}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="new-shipment" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create shipment'}
          </button>
        </>
      }
    >
      <form id="new-shipment" className="dialog-body" onSubmit={submit} noValidate>
        <Field label="Customer" error={errors.customerId}>
          <select
            className="select"
            value={form.customerId}
            onChange={(event) => set('customerId')(event.target.value)}
          >
            <option value="">Select a customer…</option>
            {data.customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </Field>

        <div className="grid-2">
          <Field label="Origin" error={errors.origin}>
            <input
              className="input"
              value={form.origin}
              onChange={(event) => set('origin')(event.target.value)}
              placeholder="Tashkent"
              autoFocus
            />
          </Field>
          <Field label="Destination" error={errors.destination}>
            <input
              className="input"
              value={form.destination}
              onChange={(event) => set('destination')(event.target.value)}
              placeholder="Samarkand"
            />
          </Field>
        </div>

        <Field label="Cargo" error={errors.cargo}>
          <input
            className="input"
            value={form.cargo}
            onChange={(event) => set('cargo')(event.target.value)}
            placeholder="Cotton yarn, 18 pallets"
          />
        </Field>

        <div className="grid-2">
          <Field label="Pickup date" error={errors.pickupDate}>
            <input
              type="date"
              className="input"
              value={form.pickupDate}
              onChange={(event) => set('pickupDate')(event.target.value)}
            />
          </Field>
          <Field label="Delivery due" error={errors.deliveryDue}>
            <input
              type="date"
              className="input"
              value={form.deliveryDue}
              onChange={(event) => set('deliveryDue')(event.target.value)}
            />
          </Field>
        </div>

        <div className="grid-2">
          <Field label="Weight (kg)" error={errors.weightKg}>
            <input
              type="number"
              min={1}
              className="input"
              value={form.weightKg}
              onChange={(event) => set('weightKg')(event.target.value)}
            />
          </Field>
          <Field label="Price (USD)" error={errors.price}>
            <input
              type="number"
              min={0}
              step={10}
              className="input"
              value={form.price}
              onChange={(event) => set('price')(event.target.value)}
            />
          </Field>
        </div>

        <div className="grid-2">
          <Field label="Driver" hint="optional">
            <select
              className="select"
              value={form.driverId}
              onChange={(event) => set('driverId')(event.target.value)}
            >
              <option value="">Unassigned</option>
              {availableDrivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.name} · {driver.status.replace('_', ' ')}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Vehicle" hint="optional">
            <select
              className="select"
              value={form.vehicleId}
              onChange={(event) => set('vehicleId')(event.target.value)}
            >
              <option value="">Unassigned</option>
              {availableVehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.plate} · {vehicle.kind}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Notes" hint="optional">
          <textarea
            className="input"
            style={{ height: 70, paddingTop: 8, resize: 'vertical' }}
            value={form.notes}
            onChange={(event) => set('notes')(event.target.value)}
            placeholder="Loading dock, temperature requirements, broker contact…"
          />
        </Field>
      </form>
    </Dialog>
  )
}
