# Deployment guide

From an empty machine to a live site on your own domain.

---

## 1. Install Node.js

Node **20 or newer** (22 LTS recommended).

- Windows / macOS: download the LTS installer from <https://nodejs.org>
- Linux: `curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash - && sudo apt install -y nodejs`

Check:

```bash
node -v    # v20.x or newer
npm -v
```

---

## 2. Install dependencies

```bash
cd bonanza-web
npm install
```

---

## 3. Environment variables

```bash
cp .env.example .env
```

Generate a session secret and paste it into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Minimum to run locally:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/bonanza?schema=public"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/bonanza?schema=public"
SESSION_SECRET="<the 64 hex characters you just generated>"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
SEED_ADMIN_EMAIL="admin@bonanza.ae"
SEED_ADMIN_PASSWORD="<a strong password>"
```

**Never commit `.env`.** It is already in `.gitignore`.

---

## 4. PostgreSQL

**Option A — managed (recommended for Vercel).** Create a database on
[Neon](https://neon.tech), [Supabase](https://supabase.com) or Vercel Postgres. Copy the
**pooled** connection string into `DATABASE_URL` and the **direct** one into
`DIRECT_URL`. Append `?sslmode=require` if the provider asks for it.

**Option B — local.**

```bash
# macOS
brew install postgresql@16 && brew services start postgresql@16
createdb bonanza

# Ubuntu/Debian
sudo apt install postgresql
sudo -u postgres createdb bonanza
sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"

# Windows: install from https://www.postgresql.org/download/windows/
#          then create the "bonanza" database in pgAdmin
```

---

## 5. Prisma migrations

First time (creates `prisma/migrations/`):

```bash
npm run db:migrate -- --name init
```

On any machine afterwards, and in production:

```bash
npm run db:deploy
```

Inspect data at any time with `npm run db:studio`.

---

## 6. Import the menu

Generate the report first and read it:

```bash
npm run menu:report
```

Open `menu-import-report.md`. Sections 6 and 7 list anything that needs a human. With
the supplied file both are empty — 199 items, 0 ambiguous prices.

Then import:

```bash
npm run db:seed
```

This also creates the restaurant settings row and the bootstrap admin.

Re-running is safe: existing menu rows are left untouched. To force source values back
over admin edits: `MENU_IMPORT_OVERWRITE=true npm run db:seed`.

---

## 7. Create an admin

The seed creates one from `SEED_ADMIN_*`. To add or reset another:

```bash
npm run admin:create -- --email manager@bonanza.ae --name "Branch Manager" \
                        --phone "+971501234567" --password "Str0ngPassw0rd"
```

Existing users are promoted to `ADMIN` and all their sessions are dropped.

---

## 8. Google Maps

1. Open <https://console.cloud.google.com> → create a project → enable billing.
2. **APIs & Services → Library** → enable exactly:
   - Maps JavaScript API
   - Places API
   - Geocoding API
3. **Credentials → Create credentials → API key.** Make **two** keys.

**Browser key** → `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`

- Application restrictions: **HTTP referrers**
  - `http://localhost:3000/*`
  - `https://yourdomain.ae/*`
  - `https://*.vercel.app/*` (only while testing previews)
- API restrictions: the three APIs above and nothing else

**Server key** → `GOOGLE_MAPS_SERVER_API_KEY`

- Application restrictions: **IP addresses** where possible
- API restrictions: Geocoding API only

Then set a **budget alert** in Google Cloud Billing. An unrestricted key is the single
most common way to run up a large Maps bill.

Without a key the site still works — the map areas show a message and addresses are
entered manually.

---

## 9. Authentication check

Run the app and confirm:

```bash
npm run dev
```

- `/register` creates an account and signs you in
- `/login` rejects a wrong password and rate-limits after 8 attempts
- `/forgot-password` prints the reset link in the server console (no email provider is
  configured yet — see step 14)
- `/admin` redirects a normal customer to `/`

---

## 10. Local development

```bash
npm run dev          # http://localhost:3000
npm run typecheck    # types
npm run lint         # lint
npm test             # unit tests
```

Test the mobile layouts at 375 px, 390 px and 430 px, and the admin active-orders board
at 1280×800 landscape.

---

## 11. Production build

```bash
npm run verify       # typecheck + lint + test + build — must be green
npm start            # serve the production build locally
```

---

## 12. GitHub

```bash
git init
git add .
git commit -m "Bonanza Restaurant online ordering"
git branch -M main
git remote add origin https://github.com/<you>/bonanza-web.git
git push -u origin main
```

Confirm `.env` is **not** in the commit: `git ls-files | grep -i "^\.env$"` should print
nothing.

---

## 13. Vercel

1. <https://vercel.com/new> → import the repository.
2. Framework preset: **Next.js**. Build command and output are detected automatically
   (`npm run build` already runs `prisma generate`).
3. **Settings → Environment Variables** — add every variable from `.env` for
   *Production* and *Preview*:
   `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `NEXT_PUBLIC_APP_URL`,
   `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`, `GOOGLE_MAPS_SERVER_API_KEY`, `STORAGE_DRIVER`,
   `SESSION_TTL_DAYS`.
4. Deploy.
5. Run the migration and import against the production database — from your machine,
   with production `DATABASE_URL`/`DIRECT_URL` exported:

   ```bash
   npm run db:deploy
   npm run db:seed
   ```

> **Photo storage on Vercel.** `STORAGE_DRIVER="local"` writes to `public/uploads`,
> which is read-only and ephemeral on Vercel. Before going live there, switch to
> `vercel-blob`, `cloudinary` or `s3` and implement that branch in
> `lib/storage/index.ts` — it is one function, and only the URL is stored in Postgres.

---

## 14. Email (password reset)

No provider is wired up. `lib/mail.ts` logs the message instead of sending it, so reset
works end to end in development.

To send real email: create an account with Resend, Amazon SES or Postmark, verify your
sending domain, then replace `consoleMailer` in `lib/mail.ts` with a provider call.
Everything else stays the same.

---

## 15. Custom domain and HTTPS

1. Vercel → **Settings → Domains** → add `bonanza.ae` and `www.bonanza.ae`.
2. At your registrar, point the domain at Vercel:
   - apex: `A` record → `76.76.21.21`
   - `www`: `CNAME` → `cname.vercel-dns.com`
   (Vercel shows the exact values for your project — use those.)
3. TLS certificates are issued and renewed automatically. HTTPS is enforced, and the app
   also sends an `HSTS` header (`max-age=63072000; includeSubDomains; preload`).
4. Update `NEXT_PUBLIC_APP_URL` to `https://bonanza.ae` and redeploy so password-reset
   links use the real domain.
5. Add `https://bonanza.ae/*` to the Google Maps browser key referrer list and remove
   the `*.vercel.app` entry.

---

## 16. Go-live checklist

- [ ] `npm run verify` green
- [ ] Production database migrated and seeded; `menu-import-report.md` reviewed
- [ ] Admin can sign in; a customer account cannot reach `/admin`
- [ ] Restaurant settings filled in: address, phone, map pin, hours, delivery fee, VAT,
      minimum order, estimated delivery time
- [ ] A real test order placed end to end and moved through every status
- [ ] Maps keys restricted; billing budget alert set
- [ ] Photo storage driver switched off `local` if hosting on Vercel
- [ ] Email provider wired up for password reset
- [ ] `SESSION_SECRET` is unique to production and not shared with preview
- [ ] Database backups enabled with your Postgres provider
