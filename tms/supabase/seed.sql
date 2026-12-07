-- ============================================================================
-- Manifest TMS — sample data
-- Optional. Run after schema.sql to give a fresh project something to look at.
-- Delete these rows (or skip this file) when you start entering real data.
-- ============================================================================

do $$
declare
  c_navoiy    uuid;
  c_silk      uuid;
  c_fargana   uuid;
  c_almaty    uuid;
  d_sardor    uuid;
  d_rustam    uuid;
  d_bekzod    uuid;
  v_curtain   uuid;
  v_reefer    uuid;
  v_flatbed   uuid;
  s_id        uuid;
begin
  insert into public.customers (name, contact, email, phone, city)
  values ('Navoiy Textile Export', 'Kamola Rasulova', 'kamola@navoiytextile.uz', '+998 79 226 41 08', 'Navoiy')
  returning id into c_navoiy;

  insert into public.customers (name, contact, email, phone, city)
  values ('Silk Road Agro', 'Timur Saidov', 'timur@silkroadagro.uz', '+998 71 200 55 12', 'Tashkent')
  returning id into c_silk;

  insert into public.customers (name, contact, email, phone, city)
  values ('Fergana Fruit Co.', 'Nodira Yuldasheva', 'export@ferganafruit.uz', '+998 73 244 18 77', 'Fergana')
  returning id into c_fargana;

  insert into public.customers (name, contact, email, phone, city)
  values ('Almaty Trade House', 'Aigerim Bekova', 'logistics@almatytrade.kz', '+7 727 313 44 90', 'Almaty')
  returning id into c_almaty;

  insert into public.drivers (name, phone, license, status)
  values ('Sardor Karimov', '+998 90 123 44 51', 'UZ-AK-884120', 'on_trip')
  returning id into d_sardor;

  insert into public.drivers (name, phone, license, status)
  values ('Rustam Yoʻldoshev', '+998 93 771 20 09', 'UZ-BK-119344', 'on_trip')
  returning id into d_rustam;

  insert into public.drivers (name, phone, license, status)
  values ('Bekzod Tursunov', '+998 94 508 66 12', 'UZ-CK-552071', 'available')
  returning id into d_bekzod;

  insert into public.vehicles (plate, kind, capacity_kg, status)
  values ('01 A 245 KA', 'Curtainsider 20t', 20000, 'in_use')
  returning id into v_curtain;

  insert into public.vehicles (plate, kind, capacity_kg, status)
  values ('01 B 781 MA', 'Refrigerated 18t', 18000, 'in_use')
  returning id into v_reefer;

  insert into public.vehicles (plate, kind, capacity_kg, status)
  values ('10 C 340 DA', 'Flatbed 22t', 22000, 'available')
  returning id into v_flatbed;

  -- In transit
  insert into public.shipments
    (ref, customer_id, driver_id, vehicle_id, origin, destination, pickup_date, delivery_due,
     status, cargo, weight_kg, price, notes)
  values
    ('MNF-26-1041', c_navoiy, d_sardor, v_curtain, 'Navoiy', 'Tashkent',
     current_date - 1, current_date + 1, 'in_transit', 'Cotton yarn, 18 pallets', 17400, 1450,
     'Tarpaulin required. Loading dock B at origin.')
  returning id into s_id;

  insert into public.shipment_events (shipment_id, at, status, title, note)
  values
    (s_id, now() - interval '3 days', 'booked',     'Shipment booked',  'Order confirmed and entered into the system.'),
    (s_id, now() - interval '30 hours', 'picked_up', 'Cargo picked up',  'Driver confirmed loading at origin warehouse.'),
    (s_id, now() - interval '20 hours', 'in_transit', 'Departed origin', 'Vehicle left the loading point, GPS active.');

  -- At customs
  insert into public.shipments
    (ref, customer_id, driver_id, vehicle_id, origin, destination, pickup_date, delivery_due,
     status, cargo, weight_kg, price, notes)
  values
    ('MNF-26-1042', c_almaty, d_rustam, v_reefer, 'Tashkent', 'Bishkek',
     current_date - 3, current_date + 1, 'customs', 'Dried fruit, 15 t', 15000, 1870,
     'Broker: Asia Trans. Certificate of origin pending.');

  -- Booked, not yet assigned
  insert into public.shipments
    (ref, customer_id, origin, destination, pickup_date, delivery_due, status, cargo, weight_kg, price)
  values
    ('MNF-26-1043', c_silk, 'Tashkent', 'Samarkand', current_date + 1, current_date + 3,
     'booked', 'Wheat flour, 22 t bulk', 22000, 1320),
    ('MNF-26-1044', c_fargana, 'Fergana', 'Tashkent', current_date + 2, current_date + 3,
     'booked', 'Dried apricots, 12 t', 12000, 1490);

  -- Delivered, one of them late
  insert into public.shipments
    (ref, customer_id, driver_id, vehicle_id, origin, destination, pickup_date, delivery_due,
     delivered_at, status, cargo, weight_kg, price)
  values
    ('MNF-26-1038', c_silk, d_bekzod, v_flatbed, 'Tashkent', 'Samarkand',
     current_date - 5, current_date - 4, now() - interval '4 days',
     'delivered', 'Wheat flour, 22 t bulk', 22000, 1290);

  insert into public.shipments
    (ref, customer_id, driver_id, vehicle_id, origin, destination, pickup_date, delivery_due,
     delivered_at, status, cargo, weight_kg, price, notes)
  values
    ('MNF-26-1037', c_almaty, d_rustam, v_reefer, 'Tashkent', 'Almaty',
     current_date - 8, current_date - 6, now() - interval '5 days',
     'delivered', 'Ceramic tiles, 640 m²', 12800, 2100, 'Delivered 1 day late — border queue.');
end $$;
