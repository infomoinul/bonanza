# Security notes

The full review is in [`ARCHITECTURE.md` §12](./ARCHITECTURE.md#12-security-review).
This file is the operational checklist and the list of known gaps.

## Reporting

Email the restaurant's technical contact. Please do not open a public issue for a
vulnerability.

## Things that must stay true

1. **Authorization is server-side.** `middleware.ts` only checks that a session cookie
   exists. Every real decision is `requireUser()` / `requireAdmin()` inside a layout,
   server action or route handler. If you add a page or an action, add the guard.
2. **Never trust the basket.** `placeOrderAction` re-reads every price from the
   database and recomputes fees, VAT and the minimum order. Do not "optimise" this by
   trusting client totals.
3. **Never trust an uploaded file's name or MIME type.** `lib/storage/index.ts` sniffs
   magic bytes and generates its own filename.
4. **Never log a password, a session token or a reset token.**
5. **Ownership checks are queries, not conditionals.** Addresses and orders are always
   fetched with `userId` in the `where` clause.

## Rotating the session secret

Changing `SESSION_SECRET` invalidates every session and every outstanding password-reset
link. Do it if you suspect exposure:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Set it in Vercel, redeploy, then optionally clear the tables:

```sql
DELETE FROM sessions;
DELETE FROM password_reset_tokens;
```

## Known gaps before launch

| Gap | Impact | Fix |
|---|---|---|
| No email provider | Password-reset links are written to the server log instead of sent | Replace `consoleMailer` in `lib/mail.ts` (Resend / SES / Postmark) |
| `STORAGE_DRIVER="local"` | Uploaded photos do not persist on Vercel | Switch to `vercel-blob`, `cloudinary` or `s3` and implement that branch in `lib/storage/index.ts` |
| Card payment inactive | Only Cash on Delivery is offered | Implement a `PaymentProvider` in `lib/payments/index.ts` and set `PAYMENT_CARD_PROVIDER` |
| No 2FA for admins | An admin password alone grants access | Add TOTP, or restrict `/admin` by IP at the edge |
| No audit log beyond order status | Menu and settings edits are not attributed | Extend the pattern in `OrderStatusEvent` to menu and settings changes |
| Rate limiter fails open | If Postgres is unreachable, requests are allowed through | Intentional (availability over strictness) — change `lib/auth/rate-limit.ts` if you prefer fail-closed |

## Dependency hygiene

```bash
npm audit
npm outdated
```

Keep `next`, `@prisma/client` and `prisma` on matching minor versions and re-run
`npm run verify` after any upgrade.
