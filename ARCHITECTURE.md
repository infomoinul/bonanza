# Bonanza Restaurant — Architecture

This document covers the design decisions behind the build: requirements, data model,
authentication, ordering workflow, maps, payments, structure, configuration and the
security review.

---

## 1. Requirements summary

**Goal.** A real, functional full-stack online ordering system for Bonanza Restaurant
(UAE, AED) — not a visual demonstration.

**Actors.**

- **Customer** — registers, signs in, saves multiple delivery addresses with a map pin,
  browses the menu, builds a basket with quantities and per-item notes, checks out,
  tracks the order live, sees past orders.
- **Admin** — signs in, manages the menu (names, Bengali names, prices, photos,
  category/section, availability, featured), watches active orders, changes order
  status, sees delivery locations on one map, reviews order history, and configures the
  restaurant (hours, fees, VAT, minimum order, ordering on/off).

**Non-negotiable menu rules.** The supplied source file governs categories, sections,
item numbers, names, Bengali names and prices. Nothing is invented, renumbered,
re-spelled or re-priced. A `/` inside a food name is part of the name. Genuinely
ambiguous prices are flagged for a human, never guessed. No automatic size variants.

**Constraints.** Mobile-first customer site (375 / 390 / 430 px), tablet-first admin
active-orders board (10-inch Android, landscape). TypeScript strict mode.
Vercel-deployable. All authorization enforced server-side.

---

## 2. Architecture overview

```
┌──────────────────────────────────────────────────────────────────────┐
│  Browser                                                             │
│  ┌────────────────────┐   ┌───────────────────┐  ┌────────────────┐  │
│  │ Customer (RSC +    │   │ Admin (RSC +      │  │ Basket         │  │
│  │ client islands)    │   │ client islands)   │  │ (localStorage) │  │
│  └─────────┬──────────┘   └────────┬──────────┘  └────────────────┘  │
└────────────┼───────────────────────┼─────────────────────────────────┘
             │ Server Actions        │ Server Actions + polling fetch
             ▼                       ▼
┌──────────────────────────────────────────────────────────────────────┐
│  Next.js App Router (Node runtime)                                   │
│                                                                      │
│  middleware.ts  ── cookie presence gate + same-origin CSRF check     │
│        │                                                             │
│  guards.ts      ── requireUser / requireAdmin  (REAL authorization)  │
│        │                                                             │
│  app/actions/*  ── Zod validation → business rules → Prisma          │
│  app/api/*      ── read-only JSON for live polling                   │
│        │                                                             │
│  lib/           ── pure domain logic (parser, money, totals, hours)  │
└────────────┬─────────────────────────────────────────────────────────┘
             ▼
┌──────────────────────────────────────────────────────────────────────┐
│  PostgreSQL (Prisma)                                                 │
│  users · sessions · addresses · menu_* · orders · settings           │
└──────────────────────────────────────────────────────────────────────┘
             ▲
             │  one-way import (never written back)
┌──────────────────────────────────────────────────────────────────────┐
│  data/Item NAme.txt  →  lib/menu/parser.ts  →  menu-import-report.md  │
└──────────────────────────────────────────────────────────────────────┘
```

**Principles.**

1. **The server is the authority.** Prices, availability, fees, VAT, the minimum order,
   opening hours and every permission check are recomputed server-side. The client
   basket is a convenience, never an input to what a customer is charged.
2. **Pure domain logic is separated from I/O.** The menu parser, money arithmetic,
   order totals, opening-hours maths and status transitions are pure functions with no
   database or framework dependency, which is what makes them testable.
3. **Orders are immutable snapshots.** Item names, prices and the delivery address are
   copied onto the order. Editing the menu later never rewrites history.
4. **Source data is never silently corrected.** Questionable lines are imported as-is
   and flagged.

---

## 3. Database ERD

```
                ┌───────────────┐
                │     User      │  role: CUSTOMER | ADMIN
                └───┬───┬───┬───┘
      1..*          │   │   │            1..*
   ┌────────────────┘   │   └────────────────────┐
   ▼                    ▼                        ▼
┌─────────┐      ┌────────────┐          ┌────────────────────┐
│ Address │      │  Session   │          │ PasswordResetToken │
└────┬────┘      └────────────┘          └────────────────────┘
     │ 0..1 (nullable snapshot link)
     ▼
┌──────────────────────────────────────────────┐
│                   Order                      │
│  orderNumber (unique)  BON-YYYYMMDD-NNNNN    │
│  customer snapshot: name, phone, email       │
│  address snapshot: label…city, lat, lng      │
│  money: subtotal, deliveryFee, vatRate,      │
│         vatAmount, discount, grandTotal      │
│  paymentMethod, paymentStatus, status        │
└───┬───────────────────────────────┬──────────┘
    │ 1..*                          │ 1..*
    ▼                               ▼
┌───────────────────────┐   ┌──────────────────────┐
│      OrderItem        │   │  OrderStatusEvent    │
│  itemNumber, name,    │   │  from → to, note,    │
│  nameBn, unitPrice,   │   │  changedBy, at       │
│  quantity, lineTotal, │   └──────────────────────┘
│  note   (all snapshot)│
└───────┬───────────────┘
        │ 0..1  (SetNull — history survives menu deletion)
        ▼
┌──────────────────┐        ┌──────────────────┐        ┌────────────────┐
│  MenuCategory    │──1..*─▶│   MenuSection    │──1..*─▶│    MenuItem    │
│  slug, name,     │        │  slug, name,     │        │  itemNumber ★  │
│  displayOrder    │        │  sourceHeading   │        │  name, nameBn, │
└────────┬─────────┘        └──────────────────┘        │  price, avail, │
         │                                              │  featured,     │
         └──────────────────1..*───────────────────────▶│  imageUrl      │
                     (items with no section)            └───┬────────┬───┘
                                                            │ 1..*   │ 0..*
                                                            ▼        ▼
                                                  ┌────────────┐ ┌──────────────────┐
                                                  │ MenuImage  │ │ MenuItemVariant  │
                                                  └────────────┘ │ (empty after     │
                                                                 │  import)         │
                                                                 └──────────────────┘

┌────────────────────┐   ┌─────────────┐
│ RestaurantSettings │   │  RateLimit  │  fixed-window counters
│  (single row)      │   └─────────────┘
└────────────────────┘
```

★ `MenuItem.itemNumber` is unique and is the number printed on the paper menu. It is
never generated or reassigned.

**Money.** Every amount is `Decimal(10,2)` in Postgres. In application code amounts are
plain numbers, and arithmetic goes through `lib/money.ts`, which works in integer fils
(1 AED = 100 fils) so `1.5 × 3` is exactly `4.5`.

**Deletion behaviour.** Deleting a user cascades to their sessions, addresses and reset
tokens but sets `Order.userId` to null, so revenue history survives. Deleting a menu
item sets `OrderItem.menuItemId` to null — the snapshot fields keep the order readable.

---

## 4. Menu import strategy

`data/Item NAme.txt` → `lib/menu/parser.ts` (pure) → `lib/menu/report.ts` →
`menu-import-report.md` → `prisma/seed.ts` → database.

**Line classification.** `[Page N]` markers are ignored. `Tab Heading: X` starts a
category. `^\d+[.)]` starts an item. Any other non-empty line is a section heading.

**Price extraction.** The parser first tests for a `number/number` shape (`17/22`); if
found it stops and flags the line rather than guessing. Otherwise it takes the **last**
numeric token, optionally followed by a currency word, as the price. Everything before
it is the name. This handles every separator in the file:

```
-  hyphen        1. Chicken Burger - 12
–  en dash      16. French Fry – 9
—  em dash     106. Fufu With Egussi Soup—17
.. double dot  107. Fufu with Okro Soup..17
-- double hyph 108. Fufu With Stew--17
(none)          18. Chicken Fry Half/Full 19
trailing AED   152. Vegetable Clear Soup 26 AED
leading  AED    47. Deshi Chicken Vuna — দেশি মুরগির ভুনা — AED 18
```

**Why `/` is safe.** The ambiguity test requires digits on *both* sides of the slash.
`Regula/Spice`, `Half/Full` and `Masala/Bhuna` have letters, so they never match and the
slash stays in the name. This is covered by dedicated tests.

**Bengali split.** An em/en dash is only treated as a name/Bengali separator when the
line actually contains Bengali script (U+0980–U+09FF). That is what stops
`Fufu With Egussi Soup—17` from being misread as having a Bengali name.

**Deliberate mappings** (each one is reported in `menu-import-report.md`):

| Source | Website | Why |
|---|---|---|
| `Thai & Chinese` + `THAI/CHINESE2` | one category `Thai & Chinese` | The second is a continuation page, not a category. |
| Bengali section `CHICKEN CURRY` | displayed as `Bengali Curry / Fish Items` | The block contains fish, prawn and duck. The verbatim heading is kept on the record in `MenuSection.sourceHeading`. |
| Biryani items 21–28 | implicit section `Biryani` | They are printed before the first `PULAO` heading. |
| Asian items 74–81 | implicit section `Chicken` | Printed before the first `BEEF CURRY` heading. |
| Naan/Parata/Rice items 185–193 | implicit section `Rice, Parata & Naan` | Printed as one unlabelled block. Split them in `/admin/menu` if you want three sections. |

**Idempotency.** Categories and sections are upserted. Items are created if their
`itemNumber` is new and otherwise left untouched, so a re-import never overwrites an
admin's price or photo. `MENU_IMPORT_OVERWRITE=true` forces source values back on.

---

## 5. Authentication design

Custom session authentication, no third-party dependency.

**Hashing.** `node:crypto` scrypt with OWASP parameters (N=2¹⁶, r=8, p=1, 64-byte key,
16-byte random salt). Stored as `scrypt$N$r$p$salt$hash`. Verification is
constant-time (`timingSafeEqual`). No native module, so it installs and deploys
anywhere. A failed lookup still runs a dummy verification so response timing does not
reveal which emails are registered.

**Sessions.** The cookie carries only a 32-byte random token. The authoritative record
lives in the `sessions` table, keyed by an HMAC-SHA256 of that token — a database leak
yields no usable sessions. Cookies are `HttpOnly`, `SameSite=Lax`, `Secure` in
production, `Path=/`, with an explicit expiry (default 30 days). Sessions are revocable:
a password change or reset deletes every session for that user.

**Password reset.** A random token is emailed (see `lib/mail.ts`); only its hash is
stored, it expires in 60 minutes, is single-use, and using it invalidates all other
outstanding tokens and all sessions. The "forgot password" response is identical whether
or not the address exists.

**Authorization.** `requireUser()` / `requireAdmin()` run on the server in every
protected layout, page, server action and route handler. `middleware.ts` only checks
that a cookie exists — a cheap first gate, never the actual decision. The admin area
redirects non-admins to `/` rather than showing a 403, so its existence is not
advertised.

**Rate limiting.** Postgres-backed fixed windows (in-memory counters are useless on
serverless): login 8 per 10 min per IP *and* per email, registration 5/hour, password
reset 5/hour, order placement 12 per 10 min per user, uploads 40 per 10 min.

---

## 6. Ordering workflow

```
Menu ──add──▶ Basket (localStorage) ──▶ Checkout ──▶ placeOrderAction ──▶ Order
                                                            │
                                    ┌───────────────────────┴───────────────────────┐
                                    │ server-side, in one transaction:              │
                                    │  • customer is signed in                      │
                                    │  • rate limit                                 │
                                    │  • Zod validation of the payload              │
                                    │  • restaurant open AND ordering enabled       │
                                    │  • address belongs to this customer           │
                                    │  • every line re-priced from the database     │
                                    │  • every item re-checked for availability     │
                                    │  • totals recomputed (fee, VAT, minimum)      │
                                    │  • order number allocated                     │
                                    │  • customer + address snapshotted onto order  │
                                    │  • status event NEW recorded                  │
                                    └───────────────────────────────────────────────┘
```

**Status machine** (enforced in `lib/orders/status.ts`, validated server-side):

```
NEW ──▶ CONFIRMED ──▶ PREPARING ──▶ READY ──▶ OUT_FOR_DELIVERY ──▶ DELIVERED
 │           │             │           │              │
 └───────────┴─────────────┴───────────┴──────────────┴──▶ CANCELLED

NEW may also skip straight to PREPARING.  DELIVERED and CANCELLED are terminal.
```

A customer may cancel only while the order is still `NEW`. An admin can never move an
order backwards; a stale tablet that submits an outdated transition is rejected with a
clear message.

**Order numbers.** `BON-YYYYMMDD-NNNNN`, where the date is the restaurant's local day
(Asia/Dubai) and the sequence is per day. Allocation reads the highest existing number
and then confirms the first free slot; the unique index is the final backstop.

**Live updates.** The customer tracker polls a tiny JSON endpoint every 12 s and stops
at a terminal status. The admin boards poll every 12 s and also refresh on tab focus and
on device wake. Nothing reloads the page. `hooks/useActiveOrders.ts` is the single
seam — replace its `fetch` with an `EventSource` or a Postgres realtime subscription and
no component changes.

---

## 7. Google Maps design

| Where | What |
|---|---|
| Address form | Places Autocomplete (restricted to the UAE), draggable pin, click-to-place, "use my location", reverse geocoding to prefill street / area / city |
| Checkout | The chosen saved address; new addresses can be added inline |
| Order page | "Open in Google Maps" directions link |
| Admin order map | One map with the restaurant marker plus a numbered marker per active delivery; clicking a marker shows order number, customer, phone, address, time, status, total and a directions link |

**Loading.** `lib/maps/loader.ts` injects the script exactly once per page and returns a
shared promise. The API surface used is declared by hand in `types/google-maps.d.ts` —
Maps JavaScript API, Places Autocomplete and Geocoding only — which documents precisely
what to restrict the key to and keeps the build independent of a types package.

**Degradation.** With no key configured, or if the script fails, the map area shows a
clear message and every form still works with manual entry. Ordering never depends on
Maps being reachable.

**Key handling.** `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is a browser key and must be
restricted by HTTP referrer and to those three APIs. `GOOGLE_MAPS_SERVER_API_KEY` is
never sent to the browser. All map hosts are explicitly allowed in the CSP.

---

## 8. Payment design

Cash on Delivery is the only live method. `lib/payments/index.ts` defines a
`PaymentProvider` interface (`createIntent`, `verifyWebhook`) with a registry so a UAE
gateway — Network International N-Genius, Amazon Payment Services, Telr, or Stripe where
it fits — can be added by writing one file and setting `PAYMENT_CARD_PROVIDER`.

Rules that survive any provider:

- The site never sees or stores a full card number, CVV or expiry — hosted page or
  provider iframe/SDK only.
- Only an opaque provider reference is stored (`Order.paymentRef`).
- The amount sent to the provider is recomputed server-side.
- Payment status is confirmed by a signed server-to-server webhook, never by a browser
  redirect alone.

Until a provider is configured the checkout hides the card option, and the server
rejects a `CARD` payment method even if the request is forged.

---

## 9. Admin design

- **Dashboard** — new orders, active orders, orders today, revenue today, delivered
  today, cancelled today; recent orders; 30-day popular items; unavailable items;
  a prominent **Accept Online Orders ON/OFF** switch.
- **Active orders** — large cards for a 10-inch tablet in landscape: order number,
  elapsed time (orders older than 45 minutes get a red ring), customer and tap-to-call
  phone, every line with quantity and note, delivery address with a directions link,
  payment method and status, total, and one-tap status buttons sized for touch.
  Filter chips per status. Refreshes itself.
- **Order map** — restaurant plus numbered delivery markers, side list, info windows.
- **Order history** — search by order number, name or phone; filter by status.
- **Menu management** — search by name, Bengali name or item number; filter by category,
  section, unavailable-only, needs-review-only; edit name, Bengali name, description,
  price, category, section, display order, availability and featured; upload, replace or
  remove a photo. Item numbers are shown read-only.
- **Settings** — name, address, phone, email, map location, opening and closing time,
  minimum order, delivery fee, VAT (with rate), estimated delivery time, currency and
  the ordering switch.

---

## 10. Folder structure

```
app/
  (customer)/        menu, basket, checkout, orders, account, auth pages
  admin/             dashboard, orders/active, orders/map, orders, menu, settings
  api/               orders/[orderNumber]/status, admin/orders/active
  actions/           server actions: auth, addresses, orders, admin-*
  layout.tsx  error.tsx  not-found.tsx  globals.css
components/
  menu/  cart/  checkout/  orders/  admin/  maps/  forms/  account/  layout/  ui/
lib/
  auth/              password, session, guards, tokens, rate-limit
  db/                prisma client singleton
  menu/              parser, report, queries
  orders/            totals, status, order-number, number, queries
  addresses/  admin/  maps/  payments/  storage/  validation/
  env.ts  money.ts  format.ts  hours.ts  settings.ts  mail.ts
hooks/               useActiveOrders
prisma/              schema.prisma, seed.ts
scripts/             menu-report.ts, create-admin.ts
tests/               menu-parser, totals, hours, auth, orders
types/               view models, google-maps.d.ts
data/                Item NAme.txt  (source of truth)
public/              images/placeholder-dish.svg, uploads/
middleware.ts
```

No file is a monolith; every page is a thin server component that delegates to a query
module and a presentational component.

---

## 11. Environment variables

See `.env.example` for the annotated list. The required ones:

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Postgres connection string used at runtime |
| `DIRECT_URL` | Non-pooled connection for `prisma migrate` (same value if no pooler) |
| `SESSION_SECRET` | 64 hex characters. Rotating it signs everyone out. |
| `NEXT_PUBLIC_APP_URL` | Canonical origin, used in reset links |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Browser key — restrict by referrer |
| `GOOGLE_MAPS_SERVER_API_KEY` | Server key — never exposed |
| `STORAGE_DRIVER` | `local` \| `vercel-blob` \| `cloudinary` \| `s3` |
| `SEED_ADMIN_*` | One-time bootstrap admin |

`lib/env.ts` validates the server variables with Zod at first use, so a misconfigured
deployment fails loudly instead of signing sessions with `undefined`.

---

## 12. Security review

| Area | Measure |
|---|---|
| Passwords | scrypt (N=2¹⁶), random salt, constant-time compare, never logged. Minimum 8 chars with upper, lower and digit. |
| Sessions | Opaque token in an HttpOnly + SameSite=Lax + Secure cookie; HMAC-hashed server-side record; explicit expiry; revocable; all sessions dropped on password change or reset. |
| Authorization | `requireUser` / `requireAdmin` server-side in every protected layout, action and route handler. Middleware is only a cookie-presence gate. Every ownership check (address, order) is a `userId`-scoped query. |
| CSRF | SameSite=Lax cookies plus a same-origin check on every non-GET request in middleware. |
| XSS | React escapes all output. The one place raw HTML is produced (map info windows) escapes every interpolation. A strict CSP is set in `next.config.ts`. |
| SQL injection | Prisma parameterises everything; no raw SQL in the codebase. |
| Input validation | Zod schemas on every mutating action, applied server-side before any database work. Client validation is convenience only. |
| Price tampering | The server re-prices every line from the database and recomputes fees, VAT and the minimum order. The client basket cannot influence the charge. |
| Rate limiting | Postgres-backed windows on login, registration, password reset, order placement and uploads. |
| File uploads | 5 MB cap, allow-list of four image types, **magic-byte sniffing** (the browser-supplied filename and MIME type are not trusted), random generated filenames, traversal-proof deletion. |
| Enumeration | Identical responses and comparable timing for unknown vs known emails; generic password-reset confirmation. |
| Headers | CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`. `X-Powered-By` removed. |
| Secrets | `.env` git-ignored, `.env.example` committed with no real values, server env validated at boot. |
| Error handling | Generic customer-facing messages; details stay in server logs. Order creation failures roll back in a transaction. |
| Admin discovery | Non-admins are redirected to `/`, and the admin area is `noindex`. |

**Known gaps to close before launch** — see `SECURITY.md` for the full checklist:
no email provider is wired up (reset links are logged, not sent); the `local` storage
driver does not persist on Vercel; card payments are inactive by design.
