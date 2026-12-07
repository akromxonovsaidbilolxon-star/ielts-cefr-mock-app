import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../lib/store'
import { ACTIVE_STATUSES } from '../lib/types'
import { money, shortDate } from '../lib/format'
import { Icon } from '../components/Icon'
import { Avatar, Dialog, EmptyState, Field } from '../components/ui'

export function Customers() {
  const { data, actions } = useStore()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return data.customers
      .filter((customer) => !q || `${customer.name} ${customer.city} ${customer.contact}`.toLowerCase().includes(q))
      .map((customer) => {
        const shipments = data.shipments.filter((s) => s.customerId === customer.id)
        const last = [...shipments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
        return {
          customer,
          total: shipments.length,
          active: shipments.filter((s) => ACTIVE_STATUSES.includes(s.status)).length,
          revenue: shipments.reduce((sum, s) => sum + s.price, 0),
          last,
        }
      })
      .sort((a, b) => b.revenue - a.revenue)
  }, [data, query])

  const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0)

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-lede">
            {data.customers.length} accounts · {money(totalRevenue)} lifetime freight revenue.
            Open a customer to see their loads on the board.
          </p>
        </div>
        <div className="filters">
          <div className="search" style={{ width: 240, maxWidth: 'none' }}>
            <Icon name="search" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search accounts…"
              aria-label="Search customers"
            />
          </div>
          <button className="btn btn-primary" onClick={() => setOpen(true)}>
            <Icon name="plus" /> Add customer
          </button>
        </div>
      </div>

      <section className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>City</th>
              <th>Contact</th>
              <th style={{ textAlign: 'right' }}>Active</th>
              <th style={{ textAlign: 'right' }}>Shipments</th>
              <th style={{ textAlign: 'right' }}>Revenue</th>
              <th>Last booking</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ customer, total, active, revenue, last }) => (
              <tr key={customer.id}>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                    <Avatar name={customer.name} />
                    <span>
                      <div className="cell-strong">{customer.name}</div>
                      <div className="cell-sub">{customer.email}</div>
                    </span>
                  </span>
                </td>
                <td>{customer.city}</td>
                <td>{customer.contact}</td>
                <td className="num" style={{ textAlign: 'right' }}>
                  {active > 0 ? <span className="pill pill-in_transit">{active}</span> : <span className="muted">—</span>}
                </td>
                <td className="num" style={{ textAlign: 'right' }}>
                  {total}
                </td>
                <td className="num" style={{ textAlign: 'right' }}>
                  {money(revenue)}
                </td>
                <td className="nowrap tiny muted">
                  {last ? shortDate(last.createdAt.slice(0, 10)) : '—'}
                </td>
                <td style={{ textAlign: 'right' }}>
                  <Link className="btn btn-sm" to={`/shipments?customer=${customer.id}`}>
                    Loads <Icon name="chevron-right" size={12} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <EmptyState
            title="No matching customers"
            text="Add a customer to start booking shipments for them."
            action={
              <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setOpen(true)}>
                Add customer
              </button>
            }
          />
        )}
      </section>

      {open && <NewCustomerDialog onClose={() => setOpen(false)} onSubmit={actions.createCustomer} />}
    </main>
  )
}

function NewCustomerDialog({
  onClose,
  onSubmit,
}: {
  onClose: () => void
  onSubmit: (draft: { name: string; contact: string; email: string; phone: string; city: string }) => Promise<unknown>
}) {
  const [form, setForm] = useState({ name: '', contact: '', email: '', phone: '', city: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((previous) => ({ ...previous, [key]: value }))

  return (
    <Dialog
      title="Add customer"
      subtitle="Customers are the accounts you book freight for."
      onClose={onClose}
      maxWidth={520}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            disabled={saving}
            onClick={async () => {
              if (!form.name.trim()) {
                setError('Company name is required.')
                return
              }
              setSaving(true)
              await onSubmit({
                name: form.name.trim(),
                contact: form.contact.trim(),
                email: form.email.trim(),
                phone: form.phone.trim(),
                city: form.city.trim(),
              })
              setSaving(false)
              onClose()
            }}
          >
            {saving ? 'Saving…' : 'Save customer'}
          </button>
        </>
      }
    >
      <div className="dialog-body">
        <Field label="Company name" error={error}>
          <input
            className="input"
            value={form.name}
            onChange={(event) => set('name')(event.target.value)}
            placeholder="Silk Road Agro"
            autoFocus
          />
        </Field>
        <div className="grid-2">
          <Field label="Contact person">
            <input
              className="input"
              value={form.contact}
              onChange={(event) => set('contact')(event.target.value)}
              placeholder="Timur Saidov"
            />
          </Field>
          <Field label="City">
            <input
              className="input"
              value={form.city}
              onChange={(event) => set('city')(event.target.value)}
              placeholder="Tashkent"
            />
          </Field>
        </div>
        <div className="grid-2">
          <Field label="Email">
            <input
              type="email"
              className="input"
              value={form.email}
              onChange={(event) => set('email')(event.target.value)}
              placeholder="logistics@company.uz"
            />
          </Field>
          <Field label="Phone">
            <input
              className="input"
              value={form.phone}
              onChange={(event) => set('phone')(event.target.value)}
              placeholder="+998 71 000 00 00"
            />
          </Field>
        </div>
      </div>
    </Dialog>
  )
}
