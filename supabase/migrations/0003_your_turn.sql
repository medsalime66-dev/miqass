-- "It's your turn": the next customer gets 5 minutes to reach the chair.
alter table requests add column if not exists turn_at timestamptz;

create or replace function public.call_next(p_barber uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not owns_barber(p_barber) then raise exception 'NOT_ALLOWED'; end if;
  update requests set turn_at = now()
   where id = (select id from requests where barber_id = p_barber and status = 'accepted'
               order by accepted_at limit 1)
     and turn_at is null;
end $$;

-- Finishing a cut calls the next customer automatically.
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
  update requests set turn_at = now()
   where id = (select id from requests where barber_id = b and status = 'accepted'
               order by accepted_at limit 1)
     and turn_at is null;
end $$;

-- Missed turn: after 5 minutes the barber can skip the customer.
create or replace function public.skip_request(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  select barber_id into b from requests
   where id = p_id and status = 'accepted' and turn_at < now() - interval '5 minutes';
  if b is null or not owns_barber(b) then raise exception 'NOT_ALLOWED'; end if;
  update requests set status = 'cancelled', cancelled_at = now() where id = p_id;
end $$;

grant execute on function public.call_next(uuid), public.skip_request(uuid) to authenticated;
