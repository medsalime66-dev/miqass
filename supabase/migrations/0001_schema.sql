-- Miqass schema: shops, barbers, services, requests, ratings
create extension if not exists pgcrypto;

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users on delete set null,
  name text not null,
  location_text text,
  photo_url text,
  is_open boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  user_id uuid unique references auth.users on delete set null,
  name text not null,
  photo_url text,
  chair_no int,
  accepting boolean not null default true,
  slots int not null default 5 check (slots between 5 and 8),
  completed_count int not null default 0,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  waiting_count int not null default 0,
  in_chair boolean not null default false
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers on delete cascade,
  name text not null,
  price int not null check (price >= 0)
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers on delete cascade,
  service_id uuid not null references public.services,
  customer_id uuid not null default auth.uid() references auth.users on delete cascade,
  customer_name text not null check (char_length(customer_name) between 1 and 60),
  phone text not null check (phone ~ '^[0-9 +]{8,16}$'),
  status text not null default 'pending'
    check (status in ('pending','accepted','declined','in_chair','done','cancelled')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  cancelled_at timestamptz
);
create index on public.requests (barber_id, status);
create index on public.requests (customer_id, status);
create unique index one_live_request_per_customer on public.requests (customer_id)
  where status in ('pending','accepted','in_chair');
create unique index one_client_in_chair on public.requests (barber_id)
  where status = 'in_chair';

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests on delete cascade,
  barber_id uuid not null references public.barbers on delete cascade,
  stars int not null check (stars between 1 and 5),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now()
);

-- Helpers
create or replace function public.owns_barber(p_barber uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from barbers b join shops s on s.id = b.shop_id
    where b.id = p_barber and (b.user_id = auth.uid() or s.owner_id = auth.uid())
  );
$$;

-- RLS: customers only ever see their own requests
alter table shops enable row level security;
alter table barbers enable row level security;
alter table services enable row level security;
alter table requests enable row level security;
alter table ratings enable row level security;

create policy "shops readable" on shops for select using (true);
create policy "owner updates shop" on shops for update using (owner_id = auth.uid());
create policy "barbers readable" on barbers for select using (true);
create policy "barber updates self" on barbers for update using (owns_barber(id));
create policy "services readable" on services for select using (true);
create policy "own or my chair requests" on requests for select
  using (customer_id = auth.uid() or owns_barber(barber_id));
create policy "ratings readable" on ratings for select using (true);

-- Data API access (RLS still decides which rows)
grant usage on schema public to anon, authenticated;
grant select on shops, barbers, services, ratings to anon, authenticated;
grant select on requests to authenticated;
grant update (is_open) on shops to authenticated;
grant update (accepting) on barbers to authenticated;
