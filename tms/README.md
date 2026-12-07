# Manifest TMS

Freight operations in one window: bookings, the shipment board, drivers, vehicles
and customers in a single console.

Built as a working prototype of the product category the `@icarvon.us` reel is
selling — a TMS for freight forwarders. React + TypeScript + Vite, with Supabase
as the database. It runs out of the box on a local demo dataset, so you can show
it before you touch a database.

![stages](https://img.shields.io/badge/board-booked%20→%20delivered-d1462a)

## What's in it

| Area | What works |
| --- | --- |
| **Dashboard** | Active loads, on-time delivery rate (30d vs previous 30d), delivered revenue, late/at-risk loads, live movement list with progress, status mix, activity feed, top customers |
| **Operations board** | Five stages (`booked → picked up → in transit → at customs → delivered`), drag a card to move a load, every move is written to that shipment's history; column weight totals; filters by customer, unassigned-only, free text |
| **Table view** | Same data as a dense table, overdue dates highlighted |
| **Shipment detail** | Stage stepper (click to move), full timeline, note composer, driver/vehicle reassignment, derived document checklist, load-vs-capacity warning, cancel and delete |
| **Customers** | Lifetime revenue per account, active load count, drill-through to their shipments, add-customer dialog |
| **Fleet** | Drivers and vehicles with status control, current load, delivered counts, capacity utilisation |
| **Global search** | Ref, city, cargo or customer name → straight to the shipment |
| **New shipment** | Validated form, automatic `MNF-26-####` reference, optional driver/vehicle |

## Run it

```bash
cd tms
npm install
npm run dev      # http://localhost:5175
```

No configuration needed: with no environment variables the app uses an
in-browser dataset (persisted in `localStorage`) and shows **Demo data** in the
sidebar. There is a *Reset demo data* link there too.

## Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run, in order:
   - `supabase/schema.sql` — tables, constraints, indexes, RLS policies
   - `supabase/seed.sql` *(optional)* — a handful of sample rows
3. Copy `.env.example` to `.env.local` and fill in **Project Settings → API**:

   ```bash
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon public key>
   ```

4. Restart `npm run dev`. The sidebar switches to **Supabase connected** and all
   reads and writes go to your project.

### Before real use

The schema ships with permissive demo policies (anon can read and write) so the
prototype works without auth. For production you need, at minimum:

- Supabase Auth, and a `company_id` on every table,
- policies scoped to the signed-in user's company,
- server-side validation on `shipments` (price, dates, status transitions),
- an RPC/trigger for stage changes so the event log can't be bypassed.

## Project layout

```
tms/
├── supabase/
│   ├── schema.sql          # tables, checks, indexes, RLS
│   └── seed.sql            # optional sample data
└── src/
    ├── components/         # shell, board cards, dialogs, icons, primitives
    ├── lib/
    │   ├── types.ts        # domain model + stage definitions
    │   ├── adapters.ts     # demo (localStorage) and Supabase adapters
    │   ├── store.tsx       # React context: load, mutate, refresh, errors
    │   └── seed.ts         # demo dataset, dated relative to today
    └── pages/              # Dashboard, Board, ShipmentDetail, Customers, Fleet
```

### Architecture note

`lib/adapters.ts` defines one `DataAdapter` interface with two implementations.
The demo adapter keeps a `Snapshot` in `localStorage`; the Supabase adapter maps
snake_case rows to the same domain objects. Pages never know which one is
running, so adding an API or a local SQLite build later means writing one more
adapter, not touching the UI.

## Known gaps (deliberate, for a v1 prototype)

- No authentication or per-company tenancy (see above).
- No document upload — the checklist is derived from shipment state.
- No map or GPS feed; the progress bar is time-based, not location-based.
- No invoicing, no per-shipment cost breakdown (driver pay, fuel, border fees).
- Board order inside a column is by due date; there is no manual priority.
- Drivers and vehicles can only be created via SQL for now.

## Scripts

```bash
npm run dev        # dev server on 0.0.0.0:5175
npm run build      # typecheck + production build
npm run preview    # serve the build
npm run typecheck  # tsc --noEmit
```
