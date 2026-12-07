import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  Customer,
  DriverStatus,
  Shipment,
  ShipmentStatus,
  Snapshot,
  VehicleStatus,
} from './types'
import { createAdapter, type ShipmentDraft } from './adapters'

type LoadStatus = 'loading' | 'ready' | 'error'

type Message = { kind: 'error' | 'success'; text: string } | null

const EMPTY: Snapshot = {
  customers: [],
  drivers: [],
  vehicles: [],
  shipments: [],
  events: [],
}

interface StoreValue {
  status: LoadStatus
  mode: 'demo' | 'supabase'
  data: Snapshot
  busy: boolean
  message: Message
  clearMessage: () => void
  refresh: () => Promise<void>
  actions: {
    createShipment: (draft: ShipmentDraft) => Promise<Shipment | null>
    updateShipment: (id: string, patch: Partial<Shipment>) => Promise<void>
    moveShipment: (id: string, to: ShipmentStatus) => Promise<void>
    deleteShipment: (id: string) => Promise<void>
    addNote: (id: string, note: string) => Promise<void>
    setDriverStatus: (id: string, status: DriverStatus) => Promise<void>
    setVehicleStatus: (id: string, status: VehicleStatus) => Promise<void>
    createCustomer: (draft: Omit<Customer, 'id'>) => Promise<Customer | null>
    resetDemo: () => Promise<void>
  }
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const adapterRef = useRef(createAdapter())
  const adapter = adapterRef.current

  const [status, setStatus] = useState<LoadStatus>('loading')
  const [data, setData] = useState<Snapshot>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<Message>(null)

  const refresh = useCallback(async () => {
    try {
      const snapshot = await adapter.load()
      setData(snapshot)
      setStatus('ready')
    } catch (error) {
      console.error('[manifest] load failed', error)
      setMessage({
        kind: 'error',
        text:
          error instanceof Error
            ? `${error.message} — check your Supabase URL/key and make sure supabase/schema.sql has been applied.`
            : 'Could not load data.',
      })
      setStatus('error')
    }
  }, [adapter])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 6000)
    return () => clearTimeout(timer)
  }, [message])

  const run = useCallback(
    async (fn: () => Promise<unknown>, success?: string) => {
      setBusy(true)
      try {
        await fn()
        await refresh()
        if (success) setMessage({ kind: 'success', text: success })
      } catch (error) {
        console.error('[manifest] action failed', error)
        setMessage({
          kind: 'error',
          text: error instanceof Error ? error.message : 'Something went wrong.',
        })
      } finally {
        setBusy(false)
      }
    },
    [refresh],
  )

  const actions = useMemo<StoreValue['actions']>(
    () => ({
      createShipment: async (draft) => {
        let created: Shipment | null = null
        await run(async () => {
          created = await adapter.createShipment(draft)
        }, 'Shipment created.')
        return created
      },
      updateShipment: (id, patch) => run(() => adapter.updateShipment(id, patch), 'Shipment updated.'),
      moveShipment: (id, to) => run(() => adapter.moveShipment(id, to)),
      deleteShipment: (id) => run(() => adapter.deleteShipment(id), 'Shipment deleted.'),
      addNote: (id, note) => run(() => adapter.addNote(id, note), 'Note added.'),
      setDriverStatus: (id, next) => run(() => adapter.setDriverStatus(id, next)),
      setVehicleStatus: (id, next) => run(() => adapter.setVehicleStatus(id, next)),
      createCustomer: async (draft) => {
        let created: Customer | null = null
        await run(async () => {
          created = await adapter.createCustomer(draft)
        }, 'Customer added.')
        return created
      },
      resetDemo: () => run(async () => adapter.resetDemo?.(), 'Demo data restored.'),
    }),
    [adapter, run],
  )

  const value = useMemo<StoreValue>(
    () => ({
      status,
      mode: adapter.mode,
      data,
      busy,
      message,
      clearMessage: () => setMessage(null),
      refresh,
      actions,
    }),
    [status, adapter.mode, data, busy, message, refresh, actions],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore must be used inside <StoreProvider>')
  return context
}

/** Convenience lookups used across pages. */
export function useLookups() {
  const { data } = useStore()
  return useMemo(() => {
    const customers = new Map(data.customers.map((c) => [c.id, c]))
    const drivers = new Map(data.drivers.map((d) => [d.id, d]))
    const vehicles = new Map(data.vehicles.map((v) => [v.id, v]))
    return { customers, drivers, vehicles }
  }, [data])
}
