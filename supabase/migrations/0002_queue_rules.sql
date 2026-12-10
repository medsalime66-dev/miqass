-- Queue rules live in the database. Every write to requests goes through these functions.

create or replace function public.refresh_barber(p_barber uuid) returns void
language sql security definer set search_path = public as $$
  update barbers set
    waiting_count = (select count(*) from requests where barber_id = p_barber and status = 'accepted'),
    in_chair = exists (select 1 from requests where barber_id = p_barber and status = 'in_chair')
  where id = p_barber;
$$;

create or replace function public.trg_requests_refresh() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform refresh_barber(coalesce(new.barber_id, old.barber_id));
  return null;
end $$;
create trigger requests_refresh after insert or update or delete on requests
  for each row execute function trg_requests_refresh();

-- Customer: send a request
create or replace function public.create_request(p_barber uuid, p_service uuid, p_name text, p_phone text)
returns requests language plpgsql security definer set search_path = public as $$
declare r requests; last_cancel timestamptz;
begin
  if auth.uid() is null then raise exception 'NOT_SIGNED_IN'; end if;
  if not exists (select 1 from barbers b join shops s on s.id = b.shop_id
                 where b.id = p_barber and b.accepting and s.is_open) then
    raise exception 'SHOP_CLOSED';
  end if;
  if not exists (select 1 from services where id = p_service and barber_id = p_barber) then
    raise exception 'BAD_SERVICE';
  end if;
  if exists (select 1 from requests where customer_id = auth.uid()
             and status in ('pending','accepted','in_chair')) then
    raise exception 'ALREADY_IN_QUEUE';
  end if;
  select max(cancelled_at) into last_cancel from requests
    where customer_id = auth.uid() and status = 'cancelled';
  if last_cancel > now() - interval '2 minutes' then
    raise exception 'COOLDOWN:%', ceil(extract(epoch from (last_cancel + interval '2 minutes' - now())));
  end if;
  insert into requests (barber_id, service_id, customer_id, customer_name, phone)
    values (p_barber, p_service, auth.uid(), trim(p_name), trim(p_phone)) returning * into r;
  return r;
end $$;

create or replace function public.cancel_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update requests set status = 'cancelled', cancelled_at = now()
   where id = p_id and customer_id = auth.uid() and status in ('pending','accepted');
  if not found then raise exception 'NOT_ALLOWED'; end if;
end $$;

-- Barber: accept / decline / start / finish
create or replace function public.accept_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid; used int; cap int;
begin
  select barber_id into b from requests where id = p_id and status = 'pending';
  if b is null or not owns_barber(b) then raise exception 'NOT_ALLOWED'; end if;
  select count(*) into used from requests where barber_id = b and status in ('accepted','in_chair');
  select slots into cap from barbers where id = b;
  if used >= cap then raise exception 'QUEUE_FULL'; end if;
  update requests set status = 'accepted', accepted_at = now() where id = p_id;
end $$;

create or replace function public.decline_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  select barber_id into b from requests where id = p_id and status = 'pending';
  if b is null or not owns_barber(b) then raise exception 'NOT_ALLOWED'; end if;
  update requests set status = 'declined' where id = p_id;
end $$;

create or replace function public.start_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  select barber_id into b from requests where id = p_id and status = 'accepted';
  if b is null or not owns_barber(b) then raise exception 'NOT_ALLOWED'; end if;
  if exists (select 1 from requests where barber_id = b and status = 'in_chair') then
    raise exception 'CHAIR_BUSY';
  end if;
  update requests set status = 'in_chair', started_at = now() where id = p_id;
end $$;

create or replace function public.finish_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  select barber_id into b from requests where id = p_id and status = 'in_chair';
  if b is null or not owns_barber(b) then raise exception 'NOT_ALLOWED'; end if;
  update requests set status = 'done', finished_at = now() where id = p_id;
  update barbers set completed_count = completed_count + 1,
    slots = greatest(slots, case when rating_avg >= 4.5
                                 then least(8, 5 + (completed_count + 1) / 100) else slots end)
  where id = b;
end $$;

-- Customer: rate after the cut
create or replace function public.rate_request(p_id uuid, p_stars int, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  select barber_id into b from requests where id = p_id and customer_id = auth.uid() and status = 'done';
  if b is null then raise exception 'NOT_ALLOWED'; end if;
  insert into ratings (request_id, barber_id, stars, comment) values (p_id, b, p_stars, nullif(trim(p_comment), ''));
  update barbers set rating_count = sub.c, rating_avg = sub.a
    from (select count(*) c, round(avg(stars)::numeric, 2) a from ratings where barber_id = b) sub
   where id = b;
end $$;

-- Anyone: place in line without names
create or replace function public.queue_snapshot(p_barber uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'in_chair', exists (select 1 from requests where barber_id = p_barber and status = 'in_chair'),
    'waiting', (select count(*) from requests where barber_id = p_barber and status = 'accepted'),
    'slots', (select slots from barbers where id = p_barber),
    'my_position', (select pos from (
        select customer_id, row_number() over (order by accepted_at) pos
        from requests where barber_id = p_barber and status = 'accepted') q
      where q.customer_id = auth.uid())
  );
$$;

revoke all on function public.refresh_barber(uuid) from public, anon, authenticated;
grant execute on function public.create_request(uuid,uuid,text,text), public.cancel_request(uuid),
  public.accept_request(uuid), public.decline_request(uuid), public.start_request(uuid),
  public.finish_request(uuid), public.rate_request(uuid,int,text), public.queue_snapshot(uuid)
  to authenticated;

-- Realtime
alter table requests replica identity full;
alter publication supabase_realtime add table requests, barbers, shops;
