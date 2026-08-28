# Bonanza Restaurant — Online Ordering

A production-ready online ordering website for **Bonanza Restaurant** (UAE, prices in **AED**).

Customers browse the menu, build a basket, save delivery addresses with a Google Maps
pin, place an order and track it live. Staff manage the menu, photos, availability,
orders and settings from an admin area designed for a 10-inch Android tablet.

| | |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript (strict) |
| Styling | Tailwind CSS 3.4 |
| Database | PostgreSQL + Prisma ORM 6 |
| Validation | Zod |
| Auth | Custom session auth — scrypt hashing, server-side session store, HttpOnly cookies |
| Maps | Google Maps JavaScript API + Places + Geocoding |
| Payments | Cash on Delivery (live) · card provider interface ready |
| Deploy | Vercel-ready |

---

## 1. Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
#    then edit .env — at minimum DATABASE_URL, DIRECT_URL and SESSION_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # SESSION_SECRET

# 3. Create the database schema
npm run db:migrate          # first time — creates prisma/migrations
# or, for a throwaway database:
# npm run db:push

# 4. Read the menu import report BEFORE importing
npm run menu:report
#    open menu-import-report.md and check sections 6 and 7

# 5. Import the menu + create the admin user
npm run db:seed

# 6. Run
npm run dev                 # http://localhost:3000
```

Admin area: <http://localhost:3000/admin> (sign in with `SEED_ADMIN_EMAIL`).

---

## 2. The menu is imported from one file

`data/Item NAme.txt` is the **single source of truth** for categories, sections, item
numbers, names, Bengali names and prices.

The importer follows these rules, and the test suite enforces them:

| Rule | Behaviour |
|---|---|
| Item numbers | Imported verbatim. Gaps (44, 91, 131–149, 199–210, 229–234) stay gaps. Nothing is renumbered. |
| Names | Imported verbatim. `Rue Fish` stays `Rue Fish`. `Indomiw`, `Telapia`, `Samolina` are not "corrected". |
| Bengali names | Preserved exactly, stored as UTF-8, rendered with `lang="bn"` and a Bengali font stack. |
| Prices | Only the **final numeric value** on a line is the price. |
| `/` inside a name | Part of the name, never two prices — `Chicken Shawarma Regula/Spice → AED 6`, `Beef Masala/Bhuna → AED 17`, `Chicken Fry Half/Full → AED 19`. |
| `17/22`-style lines | **Not** interpreted. The item is imported with no price, marked unavailable, flagged `needsReview` and listed in `menu-import-report.md`. |
| Size variants | None are created. One selling price per item. The schema supports variants so an admin can add them deliberately later; the customer UI only shows a size picker when variants exist. |
| `Thai & Chinese` + `THAI/CHINESE2` | Merged into one website category, with all nine sections preserved. |

Current import: **8 categories, 27 sections, 199 items, 0 ambiguous lines.**

Re-running `npm run db:seed` is safe — existing menu rows are left alone so admin
edits are never overwritten. Use `MENU_IMPORT_OVERWRITE=true npm run db:seed` to force
source values back on.

---

## 3. Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest suite |
| `npm run verify` | typecheck + lint + test + build — run this before every deploy |
| `npm run menu:report` | Regenerate `menu-import-report.md` without touching the database |
| `npm run db:migrate` | Create/apply a migration in development |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:seed` | Import the menu, settings and bootstrap admin |
| `npm run db:studio` | Prisma Studio |
| `npm run admin:create -- --email a@b.c --password 'Str0ngPass'` | Create or promote an admin |

---

## 4. Routes

**Customer**

| Route | Purpose |
|---|---|
| `/` | Menu with category tabs, sections, search |
| `/basket` | Basket, quantities, per-item notes, totals |
| `/checkout` | Address → payment → confirm |
| `/orders` | Order history |
| `/orders/[orderNumber]` | Live order tracking |
| `/account` | Profile + password |
| `/account/addresses` | Saved addresses with map picker |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth |

**Admin** (all server-side authorized)

| Route | Purpose |
|---|---|
| `/admin` | Dashboard — new/active/today counts, revenue, popular items, unavailable items |
| `/admin/orders/active` | Active orders board (tablet-optimized, live) |
| `/admin/orders/map` | All active deliveries on one Google Map |
| `/admin/orders` | Order history with search and status filter |
| `/admin/menu` | Search, filter, edit, price, photo, availability, featured |
| `/admin/settings` | Hours, fees, VAT, minimum order, location, ordering switch |

---

## 5. Documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — requirements summary, ERD, data model, auth
  design, ordering workflow, maps, payments, folder structure, environment variables
- [`DEPLOYMENT.md`](./DEPLOYMENT.md) — step-by-step production deployment
- [`SECURITY.md`](./SECURITY.md) — security review and checklist
- [`menu-import-report.md`](./menu-import-report.md) — generated import audit

---

## 6. What is deliberately not built yet

These are architected for but not implemented, exactly as scoped:

Driver login and tracking · Kitchen Display System · thermal printing · POS/TMbill
integration · WhatsApp / SMS / push notifications · coupons · loyalty · multiple
branches · QR and table ordering · AI recommendations · analytics beyond the dashboard.

Card payment is modelled (`lib/payments/index.ts`) but not switched on — the checkout
offers Cash on Delivery only until a UAE gateway is configured.
