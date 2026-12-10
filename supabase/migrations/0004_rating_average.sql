-- Keep the barber's existing rating history: update the average incrementally.
create or replace function public.rate_request(p_id uuid, p_stars int, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  select barber_id into b from requests where id = p_id and customer_id = auth.uid() and status = 'done';
  if b is null then raise exception 'NOT_ALLOWED'; end if;
  insert into ratings (request_id, barber_id, stars, comment) values (p_id, b, p_stars, nullif(trim(p_comment), ''));
  update barbers set
    rating_avg = round(((rating_avg * rating_count) + p_stars) / (rating_count + 1), 2),
    rating_count = rating_count + 1
  where id = b;
end $$;

update barbers set rating_avg = 4.71, rating_count = 62 where name = 'Ahmed Salem';
