# Affiliate Launcher

Affiliate Launcher is a [Whop](https://whop.com) app for running an affiliate program inside a Whop company. Creators configure commissions, publish offers, review applications, share creatives, inspect earnings, and process payouts. Members apply from an experience and, after approval, can view offers, download creatives, and see their own earnings.

This README is for developers working on the codebase.

## What is in the repo

| Path | Purpose |
| --- | --- |
| `app/dashboard/[companyId]` | Creator admin UI |
| `app/experiences/[experienceId]` | Affiliate portal UI |
| `app/discover` | Public marketing page |
| `app/api` | Authenticated JSON routes and Whop webhooks |
| `lib/` | Access control, Prisma, Whop SDK, earnings/payout math, validation |
| `prisma/schema.prisma` | Database schema |
| `prisma/migrations` | SQL migrations |
| `tests/` | Unit tests for core logic |
| `docs/AUDIT-2026-12.md` | December 2026 health audit |

## Requirements

- Node.js 22.x (Whop packages declare `22.x`; newer Node versions usually install with engine warnings)
- npm (this repo has a `package-lock.json`; `package.json` still lists pnpm as `packageManager`)
- PostgreSQL
- A Whop developer app and API credentials

## Local setup

1. Clone the repository and install dependencies:

```bash
git clone https://github.com/abmccull/affiliate-launcher.git
cd affiliate-launcher
npm ci
```

`postinstall` runs `prisma generate`.

2. Copy the example env file and fill in real values:

```bash
cp .env.example .env.local
```

Required variables:

```env
WHOP_API_KEY=
WHOP_WEBHOOK_SECRET=
NEXT_PUBLIC_WHOP_APP_ID=
DATABASE_URL=postgresql://user:password@localhost:5432/affiliate_launcher
```

Optional values used by the original Whop template:

```env
NEXT_PUBLIC_WHOP_AGENT_USER_ID=
NEXT_PUBLIC_WHOP_COMPANY_ID=
```

Get Whop credentials from the [developer dashboard](https://whop.com/dashboard/developer/). Do not commit `.env.local`.

3. Apply migrations to your local database:

```bash
npx prisma migrate deploy
```

Use `npx prisma migrate dev` only against a local database when you are creating a new migration.

4. Start the development server:

```bash
npm run dev
```

`npm run dev` starts the Whop proxy in front of Next.js. Open the app through the Whop developer flow rather than assuming every route works as a standalone site.

## Useful commands

```bash
npx biome check .                 # lint and format check
npx tsc --noEmit                  # typecheck
node --experimental-strip-types --import ./tests/register.mjs --test tests/*.test.ts
npm run build                     # production build
npx prisma studio                 # inspect local data
```

`npm run lint` still points at `next lint`. This project is linted with Biome; ESLint is not configured. Prefer `npx biome check .` until `package.json` scripts are updated. GitHub Actions uses that Biome command.

## Application structure

### Views

- Dashboard routes require a Whop company admin token.
- Experience routes require access to the experience. Creative, offer, and earnings pages also require an approved affiliate record.
- `/discover` is public marketing copy. Treat pricing and trial text there as product copy that still needs a human check against the live listing.

### API routes

All `/api` routes except `/api/webhooks` expect a Whop user token.

Creator admin routes also require `companyId` and confirm that programs, offers, affiliates, and creatives belong to that company.

| Method | Path | Role |
| --- | --- | --- |
| `GET`/`POST` | `/api/programs` | Read or upsert the company program |
| `GET`/`POST` | `/api/offers` | List or create offers |
| `GET`/`PUT`/`DELETE` | `/api/offers/[offerId]` | Read, update, or delete an offer |
| `GET` | `/api/affiliates` | List affiliates |
| `POST` | `/api/affiliates/apply` | Member application |
| `GET`/`PUT` | `/api/affiliates/[affiliateId]` | Affiliate detail or custom rate |
| `PUT` | `/api/affiliates/[affiliateId]/approve` | Approve an application |
| `PUT` | `/api/affiliates/[affiliateId]/reject` | Reject an application |
| `GET` | `/api/affiliates/me/earnings` | Current member earnings |
| `GET` | `/api/creatives` | List creatives for an offer or program |
| `POST` | `/api/creatives/upload` | Upload a creative through Whop attachments |
| `DELETE` | `/api/creatives/[creativeId]` | Delete a creative |
| `GET` | `/api/earnings` | Program earnings rollup |
| `GET` | `/api/payouts` | Payout batch history |
| `POST` | `/api/payouts/process` | Pay selected affiliates through Whop |
| `POST` | `/api/webhooks` | Whop webhook receiver |

Pending earnings are conversions minus recorded payouts. Payout processing only pays approved affiliates that belong to the requested program.

### Data model

- `Program` — one affiliate program per company
- `Offer` — campaign with visibility, dates, and optional rate override
- `Affiliate` — application and membership record, unique per program and user
- `Creative` — asset metadata and URL
- `EarningsEvent` — `click`, `conversion`, or `payout`
- `PayoutBatch` — batch payout attempt and result payload

## Whop app configuration

In the Whop developer dashboard, set:

- Dashboard path: `/dashboard/[companyId]/[restPath]`
- Experience path: `/experiences/[experienceId]/[restPath]`
- Discover path: `/discover`
- Webhook URL: `https://<your-host>/api/webhooks`
- Webhook event used by the current handler: `payment.succeeded`

The webhook handler validates the signature and logs payment events. It does not yet write conversion rows.

Permissions the app expects:

- `member:basic:read`
- `payment:read`
- `payment:write`

## Continuous integration

`.github/workflows/ci.yml` installs dependencies, runs Biome, typechecks, runs unit tests, and builds the app.

`.github/workflows/deploy.yml` still contains a production migration job that runs only on pushes to `main`. Its pull-request check lints with Biome and builds with placeholder environment variables. This repository's health pass did not run production migrations.

A production build can complete without `NEXT_PUBLIC_WHOP_APP_ID`. Dashboard and experience pages still need the real Whop credentials at runtime.

## Current limitations

- Affiliate link clicks and payment conversions are not automatically attributed yet.
- Webhook payment handling is log-only.
- Earnings queries load events into memory and are aimed at small programs.
- Next.js `15.3.2` on `main` is outdated and has published security advisories. Dependency upgrades that touch `package.json` / `package-lock.json` are tracked separately from this README; see `docs/AUDIT-2026-12.md`.
- There is no seed script, even though `package.json` still defines `db:seed`.

## Further reading

- `docs/AUDIT-2026-12.md` — ranked health findings
- `DEPLOYMENT.md` — older Vercel deployment notes
- `TESTING_GUIDE.md` — manual Whop test plan
- `QUICK_START.md` — older setup notes; prefer this README for local development
