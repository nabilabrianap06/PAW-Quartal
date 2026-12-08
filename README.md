# Quartal: Qurban Digital + Halal Monitor

This is a local demo of **Quartal**, a qurban tracking web app with five demo locations. Outside the qurban season it becomes a **halal slaughterhouse monitoring system**. It's built with Next.js 16 (App Router), React 19 and plain CSS. It implements the Hi-fi design from the Figma file.

Choose a Qurban location on the tracking page, field portal (`/panit`), or coupon scanner (`/acara`). Masjid Al-Mustadam is the default and keeps its existing animal and coupon IDs. The other four locations are fictional, each with three sample animals and three demo coupon codes shown in the scanner. Stage updates, photo uploads, and coupon redemptions are stored using unique IDs for each location.

The home page switches modes by the Hijri date. During 1–13 Dhul Hijjah it runs qurban tracking; the rest of the year it points to the Halal Monitor. Add `?season=qurban`, `?season=prep` or `?season=halal` to the home URL to preview a mode. The full feature and UI/UX write-up is in [`docs/halal-monitor.md`](docs/halal-monitor.md).

## Pages: Halal Monitor (year-round)

| Route | What it does |
|---|---|
| `/halal` | Hub: batch verification box, network compliance score, slaughterhouse explorer (sorted with sites that need attention first), latest verdicts, and the 10 halal control points |
| `/halal/rph/[id]` | Slaughterhouse profile: compliance ring, 14-day trend, pass rate per control point, batch history, findings with corrective actions, BPJPH certificate and Juleha slaughterer roster |
| `/halal/batch/[code]` | Public verification page (the QR target on carcass tags): verdict banner, checklist results, slaughterer, evidence and a printable certificate |
| `/halal/inspeksi` | Inspector phone portal: PIN, batch setup, one control point per screen (Pass / Fail / N/A with notes and a photo), review, submit |

Every qurban animal page (`/hewan/[id]`) now also has a **Halal slaughter check** card that uses the same checklist.

## Pages: Qurban tracking

| Route | What it does |
|---|---|
| `/` | Live dashboard with count-up stats, search and filters (ID, donor name, type, stage, location), animal cards and links to Halal Monitor, About, and the user guide |
| `/hewan/[id]` | Animal detail: 7-stage timeline, photo gallery, live vs carcass weight, shohibul list, and Maps links and the Follow animal button |
| `/register` | Sign-up form with email-format, password-strength and duplicate-email checks |
| `/verify-email` | 6-digit code entry: paste support, 10-minute countdown, resend |
| `/login` | Log in, with "incorrect credentials" and "unverified account" errors |
| `/dashboard` | The donor's followed animals |
| `/about` | Project overview, team and roles |
| `/guide` | Short user manual for tracking, the committee portals, and Halal Monitor |
| `/panit` | Field committee portal: PIN, choose an animal and stage, preview and save the update with an optional camera or device photo |
| `/acara` | Event scanner: PIN, then continuous QR scanning (`BarcodeDetector`) with a manual-entry fallback. It validates demo coupon IDs and rejects a second redemption in the current Mon–Sun week (WIB) |

The home page reads the selected location on each request. Animal details use 60-second ISR and are invalidated when a stage update is saved.

## Demo data and credentials

Without a Supabase connection, the demo stores stage updates, photos, redemptions, and inspections in a local SQLite database at `.quartal-data/quartal.sqlite`. Set `QUARTAL_DB_PATH` to use a different file. Google Sheets, Google Drive, OTP email, and Web Push are planned integrations.

- The public website starts with demo animals from `lib/data.js` and displays saved stage updates and photos after reload.
- Accounts, the login session and followed animals live in `localStorage` (`lib/session.js`).
  - **Demo donor account:** `ahmad.fauzi@gmail.com` / `quartal123`.
  - Any 6-digit code verifies a new account.
- **Committee PIN** for `/panit`, `/acara` and `/halal/inspeksi`: `123456` on localhost by default. Set the server-only `QUARTAL_DEMO_PIN` to a private six-digit value for Vercel.
- Halal Monitor data comes from `lib/halal-data.js` through `lib/halal-repository.js`. Every slaughterhouse, person and certificate number there is **fictional**. Batches for the last 30 days are generated deterministically for each site and date, and each site has its own story: one is suspended after a critical stunning failure, one has an open segregation finding, one has a certificate expiring soon, and one is still pending certification.
- New inspections are saved through the server. The public `/halal/batch/<code>` page and generated QR work on other devices. Keep the total of JPEG, PNG or WebP evidence under 3.5 MB per inspection. The public verification page displays attached demo photos.
- `KPN-0311` is the already-used example each week. `KPN-0457`, `KPN-0458`, and `KPN-0459` can each be redeemed once per week. Other IDs are rejected.

## Run locally

Use Node.js 22.13 or later for built-in SQLite support.

```bash
npm install
npm run dev      # http://localhost:3000
```

The camera and scanner need HTTPS or `localhost`.

## Supabase database for a shared demo

1. Create a Supabase project, then run both SQL files in [the migrations directory](supabase/migrations) in filename order in the project's SQL Editor.
2. In the Supabase **Connect** panel, copy the **Transaction pooler** connection URI for a Vercel deployment. Add it as the server-only `QUARTAL_DATABASE_URL` environment variable. Use `.env.local` to test the hosted database from your machine. Add `sslmode=verify-full` and `sslrootcert=supabase/prod-ca-2021.crt` to the URI. The repository includes the public Supabase CA certificate for that deployment path.
3. Restart the dev server or redeploy. Stage updates, demo photos, weekly coupon redemptions, and new Halal inspections will use Supabase Postgres.

The app uses SQLite when `QUARTAL_DATABASE_URL` is unset. The migration creates an empty schema for application writes, and the sample animals and coupons still come from the app. Existing SQLite records stay in that file. The shared demo stores photos in Postgres so the record and its evidence can be saved together. Old Halal results previously created in a browser remain available only in that browser.

## Deploy to Vercel

Set up the Supabase database and private demo PIN before deploying. After deployment, submit an inspection on one device and scan its QR in another browser. Use fictional data and demo photos.

### Option A: GitHub + Vercel dashboard (recommended)

1. Push the code to GitHub:

   ```bash
   git init
   git add .
   git commit -m "Quartal front-end"
   git branch -M main
   git remote add origin https://github.com/<your-username>/quartal.git
   git push -u origin main
   ```

2. Go to https://vercel.com/new, click **Import** next to the `quartal` repo, and leave every setting on its default (Vercel detects Next.js). Click **Deploy**.
3. Every later `git push` redeploys automatically.

### Option B: Vercel CLI

```bash
npm i -g vercel
vercel          # first time: log in, then accept the defaults
vercel --prod
```

## Project structure

```
app/            routes (App Router) + globals.css (design tokens & styles)
app/halal/      Halal Monitor routes (hub, rph/[id], batch/[code], inspeksi)
components/     UI components; portal/ = /panit, /acara and /halal/inspeksi apps
components/halal/  compliance ring, trend bars, verdict chips, batch view, explorer
lib/            data.js (mock data), repository.js (data access), session.js, week.js
lib/halal-*.js  halal checklist, verdict/score rules, mock sites + data access
lib/hijri.js    Hijri date and season detection (qurban / prep / halal)
docs/           halal-monitor.md: features, UI/UX decisions, data model
```
