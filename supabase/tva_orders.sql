create table if not exists public.tva_orders (
  id uuid primary key,
  created_at timestamptz not null default now(),
  card_name text not null check (char_length(card_name) between 1 and 28),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  address text not null check (char_length(address) between 8 and 360),
  pincode text not null check (pincode ~ '^[1-9][0-9]{5}$'),
  poster text not null check (poster in ('01', '02', '03')),
  photo text not null check (char_length(photo) between 4 and 400000),
  amount_rupees integer not null check (amount_rupees > 0),
  confirmed_at timestamptz
);

alter table public.tva_orders enable row level security;
revoke all on public.tva_orders from anon, authenticated, public;
grant select, insert, update on public.tva_orders to service_role;
