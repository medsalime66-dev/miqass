# Miqass — skip the wait at the barber

Built in 90 minutes at **Supabase Builder Day, Nouakchott (10 Dec 2026)**.

In Nouakchott you walk into a barbershop and wait without knowing for how long. With Miqass you see which barbers are free, pick a service at that barber's price, send a request, and get your **live place in line** on your phone. You walk in when it's your turn and pay at the salon.

## How it works
1. **Customer** opens the app (no sign-up: anonymous Supabase session), picks an open shop, a barber and a service, and sends a request with name + phone.
2. **Barber** sees the request instantly, accepts or declines.
3. Accepted customers see "You're #N in line", updated live. When the barber finishes a cut, the next customer is **called automatically** and gets a **5-minute countdown** to reach the chair; after that the barber can skip him. The barber presses **Start** and **Finish**; the queue moves for everyone.
4. **Owner** (`/owner`): opens/closes the shop, creates a **single-use invite link valid 24 h** for new barbers (`/join/<token>`), sets **each barber's prices**, removes a barber, and can add himself as a barber.
5. After the cut the customer rates the barber (1–5 stars + "help him get better next time").

## Supabase features used
| Feature | Where |
|---|---|
| **Database (Postgres)** | `shops`, `barbers`, `services`, `requests`, `ratings` — `supabase/migrations/0001_schema.sql` |
| **Row Level Security** | A customer can read only his own request; a barber only his own queue. Names and phones are never visible to other customers. |
| **Database functions** | Every queue rule is enforced in Postgres (`supabase/migrations/0002_queue_rules.sql`): one live request per customer, 2-minute cooldown after cancelling, queue capacity (5 slots, +1 per 100 cuts at ★4.5+, max 8), accept / decline / start / finish, call next + 5-minute grace + skip (`0003_your_turn.sql`), ratings. |
| **Trigger** | keeps `barbers.waiting_count` / `in_chair` in sync so everyone can watch a barber without seeing other people's requests. |
| **Realtime** | Home, shop, queue and barber dashboard update live (`postgres_changes` on `requests`, `barbers`, `shops`). |
| **Auth** | Anonymous sign-in for customers, email + password for barbers. |

## Try it
- Customer: open the live link, tap **Elegance Barbers → Ahmed Salem**, send a request.
- Barber: open `/barber` and sign in with `barber@miqass.demo` / `Miqass2026!` → accept, start, finish. Watch the customer screen update live.

## Tests
`node scripts/e2e-test.mjs` runs the whole flow against the database (`scripts/turn-test.mjs` checks the 5-minute turn, `scripts/owner-test.mjs` the invite link, prices and removal):
```
A create ok
A second (expect ALREADY) ALREADY_IN_QUEUE
B sees A rows: 0
barber sees 1
accept ok
A snapshot {"slots":5,"waiting":1,"in_chair":false,"my_position":1}
start ok
finish ok
rate ok
B after cancel (expect COOLDOWN) COOLDOWN:120
```

## Languages
English, Arabic (right-to-left, IBM Plex Sans Arabic) and French — switch at the bottom of every screen.

## Stack
Next.js 15 (App Router) · Tailwind CSS · Supabase (`@supabase/ssr`) · Vercel. Photos from Unsplash. Deployed on Vercel from `main`.
