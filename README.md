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
| `/halal/inspeksi` | Inspector phone portal (requires `inspector` role + PIN): batch setup with locked inspector identity, one control point per screen (Pass / Fail / N/A with notes and a photo), review, submit |

Every qurban animal page (`/hewan/[id]`) now also has a **Halal slaughter check** card that uses the same checklist.

## Pages: Qurban tracking & portals

| Route | What it does |
|---|---|
| `/` | Live dashboard with count-up stats, search and filters (ID, donor name, type, stage, location), animal cards and links to Halal Monitor, About, and the user guide |
| `/hewan/[id]` | Animal detail: 7-stage timeline, photo gallery, live vs carcass weight, shohibul list, and Maps links and the Follow animal button |
| `/register` | Sign-up form with email-format, password-strength and duplicate-email checks (creates a `donor` account) |
| `/verify-email` | 6-digit code entry: paste support, 10-minute countdown, resend |
| `/login` | Log in, with role-based routing to staff portals and quick-fill demo role accounts |
| `/dashboard` | The donor's followed animals |
| `/about` | Project overview, team and roles |
| `/guide` | Short user manual for tracking, the committee portals, and Halal Monitor |
| `/panit` | Field committee portal (requires `panit` role + PIN): choose an animal and stage, preview and save the update with an optional camera or device photo |
| `/acara` | Event scanner (requires `acara` role + PIN): continuous QR scanning (`BarcodeDetector`) with a manual-entry fallback. It validates demo coupon IDs and rejects a second redemption in the current Mon–Sun week (WIB) |
| `/admin` | Admin dashboard (requires `admin` role + separate Admin PIN): view all registered accounts, filter by role, and assign or change user roles (`donor`, `panit`, `acara`, `inspector`, `admin`) |

The home page reads the selected location on each request. Animal details use 60-second ISR and are invalidated when a stage update is saved.

## Demo data and credentials

Without a Supabase connection, the demo stores stage updates, photos, redemptions, and inspections in a local SQLite database at `.quartal-data/quartal.sqlite`. Set `QUARTAL_DB_PATH` to use a different file. Google Sheets, Google Drive, OTP email, and Web Push are planned integrations.

- The public website starts with demo animals from `lib/data.js` and displays saved stage updates and photos after reload.
- Accounts, roles, the login session and followed animals live in `localStorage` (`lib/session.js`). Regular `donor` accounts can only track animals and cannot open committee, inspector, or admin PIN screens.
  - **Demo donor account:** `ahmad.fauzi@gmail.com` / `quartal123`
  - **Demo halal inspector account:** `inspector@quartal.id` / `quartal123`
  - **Demo field committee (`panit`) account:** `panit@quartal.id` / `quartal123`
  - **Demo event committee (`acara`) account:** `acara@quartal.id` / `quartal123`
  - **Demo administrator account:** `admin@quartal.id` / `quartal123`
  - Any 6-digit code verifies a newly registered account.
- **PIN protection & brute-force lockout:**
  - **Committee / Inspector PIN** for `/panit`, `/acara`, and `/halal/inspeksi`: `123456` on localhost by default. Set the server-only `QUARTAL_DEMO_PIN` to a private six-digit value for Vercel.
  - **Admin PIN** for `/admin`: `654321` on localhost by default. Set the server-only `QUARTAL_ADMIN_PIN` to a private six-digit value for Vercel.
  - Entering an incorrect PIN **4 times** locks PIN verification for **2 hours** (`lib/pin-lockout.js`).
- Halal Monitor data comes from `lib/halal-data.js` through `lib/halal-repository.js`. Every slaughterhouse, person and certificate number there is **fictional**. Batches for the last 30 days are generated deterministically for each site and date, and each site has its own story: one is suspended after a critical stunning failure, one has an open segregation finding, one has a certificate expiring soon, and one is still pending certification.
- New inspections are saved through the server and signed with the logged-in inspector's verified account name. The public `/halal/batch/<code>` page and generated QR work on other devices. Keep the total of JPEG, PNG or WebP evidence under 3.5 MB per inspection. The public verification page displays attached demo photos.
- `KPN-0311` is the already-used example each week. `KPN-0457`, `KPN-0458`, and `KPN-0459` can each be redeemed once per week. Other IDs are rejected.

## Run locally

Use Node.js 22.13 or later for built-in SQLite support.

```bash
npm install
npm run dev      # http://localhost:3000