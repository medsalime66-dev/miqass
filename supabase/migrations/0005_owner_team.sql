-- Owner tools: invite barbers (24 h, single use), set prices, remove barbers, work as a barber.
alter table barbers add column if not exists active boolean not null default true;

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops on delete cascade,
  token text unique not null default replace(gen_random_uuid()::text, '-', ''),
  expires_at timestamptz not null default now() + interval '24 hours',
  used_at timestamptz,
  used_by uuid references auth.users
);
alter table invites enable row level security;
create policy "owner reads invites" on invites for select
  using (exists (select 1 from shops s where s.id = shop_id and s.owner_id = auth.uid()));
grant select on invites to authenticated;

create or replace function public.is_owner(p_shop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from shops where id = p_shop and owner_id = auth.uid());
$$;

create or replace function public.create_invite(p_shop uuid) returns text
language plpgsql security definer set search_path = public as $$
declare tok text;
begin
  if not is_owner(p_shop) then raise exception 'NOT_ALLOWED'; end if;
  insert into invites (shop_id) values (p_shop) returning token into tok;
  return tok;
end $$;

create or replace function public.invite_info(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('shop', s.name, 'expires_at', i.expires_at,
    'valid', i.used_at is null and i.expires_at > now())
  from invites i join shops s on s.id = i.shop_id where i.token = p_token;
$$;

create or replace function public.accept_invite(p_token text, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invites; bid uuid;
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'NOT_SIGNED_IN';
  end if;
  select * into inv from invites where token = p_token for update;
  if inv is null or inv.used_at is not null or inv.expires_at < now() then raise exception 'INVITE_INVALID'; end if;
  insert into barbers (shop_id, user_id, name, chair_no, photo_url)
    values (inv.shop_id, auth.uid(), trim(p_name),
            (select coalesce(max(chair_no), 0) + 1 from barbers where shop_id = inv.shop_id), null)
    returning id into bid;
  insert into services (barber_id, name, price)
    select bid, v.n, v.p from (values ('Haircut', 200), ('Beard trim', 100), ('Haircut & beard', 250)) v(n, p);
  update invites set used_at = now(), used_by = auth.uid() where id = inv.id;
  return bid;
end $$;

create or replace function public.set_price(p_service uuid, p_price int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_price < 0 or not exists (select 1 from services sv join barbers b on b.id = sv.barber_id
                                where sv.id = p_service and is_owner(b.shop_id)) then
    raise exception 'NOT_ALLOWED';
  end if;
  update services set price = p_price where id = p_service;
end $$;

create or replace function public.remove_barber(p_barber uuid) returns void
language plpgsql security definer set search_path = public as $$
declare sh uuid;
begin
  select shop_id into sh from barbers where id = p_barber;
  if sh is null or not is_owner(sh) then raise exception 'NOT_ALLOWED'; end if;
  update requests set status = 'cancelled', cancelled_at = now()
   where barber_id = p_barber and status in ('pending', 'accepted');
  update barbers set active = false, accepting = false where id = p_barber;
end $$;

create or replace function public.set_owner_barber(p_shop uuid, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner(p_shop) then raise exception 'NOT_ALLOWED'; end if;
  if exists (select 1 from barbers where shop_id = p_shop and user_id = auth.uid()) then
    update barbers set active = p_on, accepting = p_on where shop_id = p_shop and user_id = auth.uid();
  elsif p_on then
    insert into barbers (shop_id, user_id, name, chair_no)
      values (p_shop, auth.uid(), 'Owner', (select coalesce(max(chair_no), 0) + 1 from barbers where shop_id = p_shop));
  end if;
end $$;

grant execute on function public.create_invite(uuid), public.accept_invite(text, text), public.set_price(uuid, int),
  public.remove_barber(uuid), public.set_owner_barber(uuid, boolean) to authenticated;
grant execute on function public.invite_info(text) to anon, authenticated;
