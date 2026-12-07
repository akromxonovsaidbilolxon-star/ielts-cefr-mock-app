import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../lib/store'
import { ACTIVE_STATUSES } from '../lib/types'
import { Icon, type IconName } from './Icon'
import { NewShipmentDialog } from './NewShipmentDialog'
import { StatusPill } from './ui'

const ShellContext = createContext<{ openNewShipment: () => void } | null>(null)

export function useShell() {
  const context = useContext(ShellContext)
  if (!context) throw new Error('useShell must be used inside <AppShell>')
  return context
}

const NAV: { to: string; label: string; icon: IconName; countKey?: 'active' | 'customers' | 'fleet' }[] = [
  { to: '/', label: 'Dashboard', icon: 'grid' },
  { to: '/shipments', label: 'Operations board', icon: 'columns', countKey: 'active' },
  { to: '/customers', label: 'Customers', icon: 'building', countKey: 'customers' },
  { to: '/fleet', label: 'Fleet', icon: 'truck', countKey: 'fleet' },
]

function titleFor(pathname: string) {
  if (pathname === '/') return { title: 'Dashboard', sub: 'Today at a glance' }
  if (pathname.startsWith('/shipments/')) return { title: 'Shipment', sub: 'Full history and assignments' }
  if (pathname.startsWith('/shipments')) return { title: 'Operations board', sub: 'Every load, one window' }
  if (pathname.startsWith('/customers')) return { title: 'Customers', sub: 'Accounts and shipment volume' }
  if (pathname.startsWith('/fleet')) return { title: 'Fleet', sub: 'Drivers and vehicles' }
  return { title: 'Manifest', sub: '' }
}

export function AppShell() {
  const { data, mode, status, message, clearMessage, actions } = useStore()
  const navigate = useNavigate()
  const location = useLocation()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  const active = data.shipments.filter((s) => ACTIVE_STATUSES.includes(s.status)).length
  const counts = {
    active,
    customers: data.customers.length,
    fleet: data.drivers.length + data.vehicles.length,
  }
  const { title, sub } = titleFor(location.pathname)

  useEffect(() => {
    setMobileOpen(false)
    setSearchOpen(false)
    setQuery('')
  }, [location.pathname])

  useEffect(() => {
    if (!searchOpen) return
    const onDown = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setSearchOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [searchOpen])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return { shipments: [], customers: [] }
    const customerNames = new Map(data.customers.map((c) => [c.id, c.name]))
    return {
      shipments: data.shipments
        .filter((s) => {
          const haystack = [
            s.ref,
            s.origin,
            s.destination,
            s.cargo,
            customerNames.get(s.customerId) ?? '',
          ]
            .join(' ')
            .toLowerCase()
          return haystack.includes(q)
        })
        .slice(0, 6),
      customers: data.customers.filter((c) => `${c.name} ${c.city}`.toLowerCase().includes(q)).slice(0, 3),
    }
  }, [query, data])

  const hasResults = results.shipments.length + results.customers.length > 0

  return (
    <ShellContext.Provider value={{ openNewShipment: () => setNewOpen(true) }}>
      <div className="app">
        {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}

        <aside className={`sidebar${mobileOpen ? ' open' : ''}`}>
          <div className="brand">
            <span className="brand-mark">
              <Icon name="box" size={18} />
            </span>
            <div>
              <div className="brand-name">Manifest</div>
              <div className="brand-sub">TMS</div>
            </div>
          </div>

          <nav className="side-group" aria-label="Main">
            <div className="side-label">Operations</div>
            {NAV.slice(0, 2).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <Icon name={item.icon} />
                {item.label}
                {item.countKey && counts[item.countKey] > 0 && (
                  <span className="nav-count">{counts[item.countKey]}</span>
                )}
              </NavLink>
            ))}
          </nav>

          <nav className="side-group" aria-label="Directory">
            <div className="side-label">Directory</div>
            {NAV.slice(2).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <Icon name={item.icon} />
                {item.label}
                {item.countKey && counts[item.countKey] > 0 && (
                  <span className="nav-count">{counts[item.countKey]}</span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="side-footer">
            <div className="mode-card">
              <span className={`mode-dot${mode === 'supabase' ? ' live' : ''}`} />
              <div>
                <div className="mode-title">
                  {mode === 'supabase' ? 'Supabase connected' : 'Demo data'}
                </div>
                <div className="mode-text">
                  {mode === 'supabase'
                    ? 'Reading and writing to your project.'
                    : 'Stored in this browser only.'}
                </div>
                {mode === 'demo' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    style={{ marginTop: 6, height: 22, padding: 0, color: '#8ea0b2' }}
                    onClick={() => {
                      if (confirm('Restore the original demo dataset? Your local changes will be lost.')) {
                        void actions.resetDemo()
                      }
                    }}
                  >
                    Reset demo data
                  </button>
                )}
              </div>
            </div>
          </div>
        </aside>

        <div className="main">
          <header className="topbar">
            <button
              className="icon-btn mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Icon name="menu" />
            </button>

            <div>
              <div className="topbar-title">{title}</div>
              <div className="topbar-sub">{sub}</div>
            </div>

            <div className="topbar-spacer" />

            <div className="search" ref={searchRef}>
              <Icon name="search" />
              <input
                value={query}
                placeholder="Search ref, route, cargo…"
                aria-label="Search shipments and customers"
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => {
                  setQuery(event.target.value)
                  setSearchOpen(true)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setQuery('')
                    setSearchOpen(false)
                    ;(event.target as HTMLInputElement).blur()
                  }
                }}
              />
              {searchOpen && query.trim().length >= 2 && (
                <div className="search-results">
                  {!hasResults && <div className="search-empty">Nothing matches “{query.trim()}”.</div>}
                  {results.shipments.length > 0 && <div className="search-group">Shipments</div>}
                  {results.shipments.map((shipment) => (
                    <button
                      key={shipment.id}
                      className="search-hit"
                      onClick={() => navigate(`/shipments/${shipment.id}`)}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="search-hit-main">
                          {shipment.origin} → {shipment.destination}
                        </div>
                        <div className="search-hit-sub">
                          {shipment.ref} · {shipment.cargo}
                        </div>
                      </div>
                      <StatusPill status={shipment.status} plain />
                    </button>
                  ))}
                  {results.customers.length > 0 && <div className="search-group">Customers</div>}
                  {results.customers.map((customer) => (
                    <button
                      key={customer.id}
                      className="search-hit"
                      onClick={() => navigate('/customers')}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div className="search-hit-main">{customer.name}</div>
                        <div className="search-hit-sub">
                          {customer.city} · {customer.contact}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button className="btn btn-primary" onClick={() => setNewOpen(true)}>
              <Icon name="plus" />
              New shipment
            </button>
          </header>

          {status === 'loading' ? (
            <main className="page">
              <div className="skeleton" style={{ height: 34, width: 260 }} />
              <div className="kpis">
                {[0, 1, 2, 3].map((index) => (
                  <div className="skeleton" key={index} style={{ height: 110 }} />
                ))}
              </div>
              <div className="skeleton" style={{ height: 340 }} />
            </main>
          ) : (
            <Outlet />
          )}
        </div>

        {newOpen && (
          <NewShipmentDialog
            onClose={() => setNewOpen(false)}
            onCreated={(shipment) => navigate(`/shipments/${shipment.id}`)}
          />
        )}

        {message && (
          <div className={`toast${message.kind === 'error' ? ' error' : ''}`} role="status">
            <Icon name={message.kind === 'error' ? 'alert' : 'check'} size={16} />
            <span>{message.text}</span>
            <button onClick={clearMessage} aria-label="Dismiss">
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
      </div>
    </ShellContext.Provider>
  )
}
