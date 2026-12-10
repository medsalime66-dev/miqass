-- Demo data for Nouakchott
with s as (
  insert into shops (name, location_text, photo_url, is_open) values
    ('Elegance Barbers', 'Tevragh Zeina, behind Ksar roundabout', '/img/shop.jpg', true),
    ('Star Cuts', 'Madrid junction', '/img/shop2.jpg', true),
    ('Lion''s Den', 'Ksar', '/img/chair.jpg', false)
  returning id, name
), b as (
  insert into barbers (shop_id, name, chair_no, photo_url, completed_count, rating_avg, rating_count)
  select s.id, x.name, x.chair, x.photo, x.done, x.rating, x.rc
  from s join (values
    ('Elegance Barbers', 'Ahmed Salem', 1, '/img/ahmed.jpg', 198, 4.7, 61),
    ('Elegance Barbers', 'Sidi Brahim', 2, '/img/sidi.jpg', 87, 4.5, 30),
    ('Elegance Barbers', 'Moussa Ba', 3, '/img/moussa.jpg', 312, 4.9, 104),
    ('Star Cuts', 'Khalil Sow', 1, '/img/khalil.jpg', 140, 4.6, 52),
    ('Lion''s Den', 'Yacoub', 1, '/img/yacoub.jpg', 60, 4.4, 20)
  ) as x(shop, name, chair, photo, done, rating, rc) on x.shop = s.name
  returning id
)
insert into services (barber_id, name, price)
select b.id, v.name, v.price from b cross join (values
  ('Haircut', 200), ('Beard trim', 100), ('Haircut & beard', 250), ('Facial scrub', 150)
) as v(name, price);
