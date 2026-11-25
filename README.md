# MiB Lane — Luxury Transportation Across The Bay Area

A production-ready luxury chauffeur booking platform for the San Francisco Bay
Area. Instant fixed-price quotes, a full booking engine, Stripe payments,
Google Maps routing, transactional email, and a complete admin dashboard.

Built with **Next.js 15 (App Router) · TypeScript · Tailwind + shadcn/ui ·
PostgreSQL + Prisma · Stripe · Google Maps · Resend**.

---

## Features

- **Booking engine** — One Way, Round Trip, Hourly, and Airport Transfer flows
  with Google Places autocomplete, live distance/time routing, and instant
  fixed pricing per vehicle.
- **Dynamic pricing** — Base fare, distance, time, airport fees, event
  surcharges, peak-hour multipliers, per-class multipliers, gratuity, taxes,
  minimum fares — all admin-adjustable.
- **Stripe** — Checkout Sessions, deposit or full payment, webhook confirmation,
  refunds, receipts, and HTML invoices. Bookings confirm only after payment
  succeeds (with a webhook-fallback reconciliation on the confirmation page).
- **Email automations (Resend)** — Booking confirmation, receipt, ride
  reminder, driver assigned, ride completed, cancellation, refund, plus admin
  new-booking and lead notifications.
- **Admin dashboard** — Revenue metrics, bookings (search / filter / CSV
  export / status / driver assignment / cancel / refund), fleet, pricing,
  events (CRUD + highlight + auto-archive), testimonials, FAQs, and leads.
- **Marketing site** — Home with booking widget, services, dynamic fleet,
  events, about, and contact — all driven by the database.
- **Production concerns** — Zod validation, rate limiting, security headers,
  audit logs, admin-only auth (JWT cookie + middleware), SEO metadata, sitemap,
  and Vercel cron jobs.

---

## Quick start

### 1. Install

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (Neon, Supabase, RDS…) |
| `AUTH_SECRET` | Random 48+ char secret — `openssl rand -base64 48` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seed admin credentials |
| `STRIPE_SECRET_KEY` / `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe API keys |
| `STRIPE_WEBHOOK_SECRET` | From `stripe listen` or the dashboard |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Places + Maps JS (referrer-restricted) |
| `GOOGLE_MAPS_SERVER_API_KEY` | Places API (New) + Distance Matrix + Geocoding (IP-restricted) |
| `GOOGLE_DAILY_LOOKUP_LIMIT` | Optional. Site-wide cap on paid Google lookups per day (default 2000); past it, quotes pause |
| `RESEND_API_KEY` / `EMAIL_FROM` / `EMAIL_ADMIN_NOTIFICATIONS` | Email |

> The app degrades gracefully in dev: without a Maps key, quotes fall back to a
> haversine estimate; without a Resend key, emails are logged instead of sent.

### 3. Database

```bash
npm run prisma:migrate      # create the schema
npm run db:seed             # admin user, fleet, pricing, events, FAQs…
```

### 4. Run

```bash
npm run dev
```

- Site: <http://localhost:3000>
- Admin: <http://localhost:3000/admin/login> (use your `ADMIN_EMAIL` / `ADMIN_PASSWORD`)

### 5. Stripe webhooks (local)

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copy the printed `whsec_…` into `STRIPE_WEBHOOK_SECRET`.

---

## Deploy (Vercel)

1. Push to GitHub and import into Vercel.
2. Add all `.env` variables in the project settings.
3. Set the production Stripe webhook endpoint to
   `https://YOUR_DOMAIN/api/webhooks/stripe` (events: `checkout.session.completed`,
   `checkout.session.async_payment_succeeded`, `checkout.session.expired`,
   `charge.refunded`). Without `async_payment_succeeded`, bookings paid with a
   delayed method (e.g. bank debit) are never confirmed.
4. `vercel.json` already registers two crons: daily event archiving and hourly
   ride reminders. Set `CRON_SECRET` to protect them.

Build command (also in `vercel.json`):

```bash
prisma generate && prisma migrate deploy && next build
```

---

## Architecture

```
src/
  app/
    page.tsx                 Home (hero + booking widget + sections)
    book/                    Vehicle selection + checkout flow
    booking/[reference]/     Confirmation + printable invoice
    services/, fleet/, events/, about/, contact/
    admin/                   Login + (dashboard) route group
    api/                     quote · checkout · webhooks/stripe · cron
  components/                UI, site chrome, booking, admin, home
  lib/
    pricing.ts               Pure pricing engine (unit-testable)
    quote.ts                 DB + Maps + pricing bridge
    booking-service.ts       Create/confirm bookings, invoices, emails
    stripe.ts, maps.ts, auth.ts, rate-limit.ts, email/
    actions/                 Server actions (auth, bookings, events, content, contact)
prisma/
  schema.prisma              Full production schema
  seed.ts                    Seed data
```

## Booking statuses

`PENDING → AWAITING_PAYMENT → CONFIRMED → ASSIGNED → DRIVER_EN_ROUTE →
PASSENGER_ON_BOARD → COMPLETED` · plus `CANCELLED` and `REFUNDED`.

---

© MiB Lane. Serving SFO · OAK · SJC and the greater Bay Area.
