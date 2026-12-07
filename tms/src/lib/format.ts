export const money = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n)

export const compactMoney = (n: number) =>
  n >= 1000
    ? `$${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n / 1000)}k`
    : `$${n}`

export const kg = (n: number) =>
  new Intl.NumberFormat('en-US').format(Math.round(n)) + ' kg'

export const num = (n: number) => new Intl.NumberFormat('en-US').format(n)

const DAY = 86_400_000

export const todayISO = () => new Date().toISOString().slice(0, 10)

export const isoDay = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10)

export const shortDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  })

export const longDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

export const relative = (iso: string) => {
  const diff = new Date(iso).getTime() - Date.now()
  const mins = Math.round(diff / 60_000)
  const fmt = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (Math.abs(mins) < 60) return fmt.format(mins, 'minute')
  const hours = Math.round(mins / 60)
  if (Math.abs(hours) < 24) return fmt.format(hours, 'hour')
  return fmt.format(Math.round(hours / 24), 'day')
}

export const daysBetween = (a: string, b: string) =>
  Math.round(
    (new Date(b + 'T12:00:00').getTime() - new Date(a + 'T12:00:00').getTime()) / DAY,
  )

export const isLate = (dueDate: string) => {
  const due = new Date(dueDate + 'T23:59:59').getTime()
  return Date.now() > due
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')

let counter = 0
export const uid = (prefix = 'id') => {
  counter += 1
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`
}
