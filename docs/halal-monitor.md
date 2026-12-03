# Quartal Halal Monitor: features and UI/UX

Quartal started as a live qurban tracker for one mosque, which meant it sat unused about 11 months a year. The Halal Monitor turns it into a year-round tool. The same field committee, checklist mindset and transparency carry over to the slaughterhouses (RPH) that supply halal meat every day.

> All slaughterhouses, people and certificate numbers in the demo are fictional. The checklist is a monitoring aid derived from the references below. It is not an official BPJPH audit form.

## 1. Two modes, one app

| Mode | When | What the home page does |
|---|---|---|
| **Qurban** | 1–13 Dhul Hijjah | Green banner: “Qurban season is live”. Live animal tracking is the main job. |
| **Preparation** | The 10 days before 1 Dhul Hijjah | Gold banner with a countdown. Intake and shohibul registration are open. |
| **Halal monitoring** | The rest of the year | Banner points to `/halal`, with the Hijri date and days until Idul Adha. |

The mode comes from the visitor's Hijri date (`lib/hijri.js`, using the Umm al-Qura calendar through `Intl`). Indonesia's date is set by Kemenag's sidang isbat, so the windows are padded. To preview a mode, add `?season=qurban`, `?season=prep` or `?season=halal` to the home URL.

The two modes share one checklist. Every qurban animal page now has a **Halal slaughter check** card that shows the same 10 control points for its slaughter stage.

## 2. New features

### 2.1 Halal Monitor hub (`/halal`)
- **Verify a batch.** Type the code from a carcass tag, crate or receipt, or scan its QR. The box gives sample codes for verified, finding and rejected batches, and checks the code format before searching.
- **Network compliance score.** A large ring shows the average across all sites. Beside it: batches inspected, number of sites (certified and suspended), and a verdict bar for the last 30 days.
- **Slaughterhouse explorer.** Search by name, city or ID and filter by type (ruminant or poultry) and certificate status. The default sort is **needs attention first**, so problems are never buried under good scores.
- **Latest verdicts.** The six newest batches across the network.
- **What we check.** The 10 control points with their severity and source, plus the 4-step process.

### 2.2 Slaughterhouse profile (`/halal/rph/[id]`)
- Header showing type, certificate status, ownership and capacity. The **Inspect a batch** button opens the inspector portal with this site already selected.
- **Alerts** at the top of the page when a site is suspended (with the reason) or its certificate expires within 60 days.
- **Score card:** compliance ring, 4 KPIs (batches, animals, clean %, open findings), and a 14-day trend chart. Each bar is coloured by that day's worst verdict.
- **Control point performance:** the pass rate for each point, so you can see *where* a site fails (for example, segregation and not the cut).
- **Batch history** table linking to each public batch page.
- **Findings** (non-conformances): severity, open or closed, the observation, and the corrective action once closed, with its due date.
- **Certificate card** (number, issuer, issue and expiry dates, halal supervisor) and the **slaughterer roster**, showing each Juleha certificate as valid, expiring or expired (an expired slaughterer is taken off the roster).

### 2.3 Public batch verification (`/halal/batch/[code]`)
This is the page the QR on the label opens.
- A full-width **verdict banner**: green *Halal verified*, amber *Verified with finding*, or red *Not halal · rejected*. A buyer sees the answer before reading anything else.
- Each control point shows pass, fail or N/A. A failed point shows the inspector's observation.
- Batch details, the slaughterer and their Juleha status, evidence thumbnails, and the site's certificate.
- **Print certificate.** Print styles hide the navigation, so the page prints as a clean certificate.
- An unknown code shows a warning that the label may not be genuine, not just a plain 404.

### 2.4 Inspector portal (`/halal/inspeksi`, local demo PIN `123456`)
A phone-first flow, built like `/panit`:
1. **PIN** (reuses the shared keypad).
2. **Batch setup:** choose the slaughterhouse (suspended sites are disabled), the slaughterer on duty (Juleha status shown), the species and the head count (a stepper; ±100 for poultry).
3. **Checklist, one control point per screen.** Large Pass, Fail and N/A buttons (N/A only for stunning) that work with gloves on. A failed point needs a written observation and can take photo evidence from the camera. A live verdict chip and a 10-segment progress bar stay on screen. Points that come from site records are pre-filled (no stunning at this site, or an expired Juleha) and shown as “pre-filled, confirm or change”.
4. **Review:** the verdict up front, then every point. Tap any point to change it. For a rejection, the button turns red: *Submit & hold batch*.
5. **Submitting:** the server checks the PIN and checklist, calculates the verdict, assigns a unique batch code, and saves the submission with any demo photos. The demo records rejected batches with a hold verdict.
6. **Done:** the label shows a scannable QR and a link to the public batch page. Saved verdicts and demo photos are available to other devices using that link.

## 3. Verdict and score rules

| Severity | Points | Effect of a fail |
|---|---|---|
| Critical | 1 live healthy animal · 2 qualified Muslim slaughterer · 3 basmalah · 5 reversible stunning · 6 three channels cut · 7 full bleed-out before processing | Batch **rejected** (not halal) |
| Major | 4 sharp permitted knife · 8 halal/non-halal segregation | **Finding**: batch stays verified, corrective action due in 7 days |
| Minor | 9 traceable label · 10 humane handling and qibla | Observation |

**Compliance score** = the average batch score over 30 days (clean batch 100, minus 3 per minor observation; a major finding scores 70; a rejected batch scores 0), minus 15 for each open critical finding and 5 for each open major finding. A score of 95 or more is *Excellent*, 85 or more *Good*, 70 or more *Needs attention*, and anything lower *Critical*. The formula appears in the UI so slaughterhouses can see exactly how to improve.

## 4. UI/UX decisions

- **Same design system.** The mint-to-cream page background, the green primary and gold accent, glass cards, bento stats and Inter all carry over. The Halal Monitor feels like part of Quartal, not a separate product.
- **Colour means verdict, and only verdict.** Green is verified, amber is a finding, red is rejected. The same three colours appear on chips, trend bars, the distribution bar, banners and the inspector buttons, and each always comes with an icon and a word for colour-blind users.
- **Answer first.** The batch page leads with the verdict, the profile page with the score, and the review screen with the outcome before any detail.
- **Problems surface first.** Sites are sorted by risk, suspensions and expiring certificates show as alerts at the top, and open findings get an amber edge.
- **Field ergonomics.** The inspector flow uses one decision per screen, 88 px targets, a camera capture input, required notes only on failure, and pre-filled answers that still need confirming. Nothing is marked “pass” without the inspector seeing it.
- **Transparency.** Every control point shows its source, and the score formula is written out in the UI.
- **Responsive.** Three-column grids fall to two and then one, tables scroll sideways, and the portals are capped at 430 px.
- **Accessible.** The rings and charts have `aria-label`s, the Pass/Fail buttons are a `radiogroup`, and reduced-motion settings are respected, as elsewhere in the app.

## 5. Data model (planned Google Sheets tabs)

| Tab | Columns |
|---|---|
| `Slaughterhouses` | id, code, name, kind, city, province, owner, capacity, species, stunning, stunMethod, supervisor, certNo, certIssued, certExpires, suspendedSince, suspendedReason |
| `Slaughterers` | id, rphId, name, julehaNo, julehaExpires |
| `Checkpoints` | id, no, title, severity, ref (editable without a redeploy) |
| `Batches` | code, rphId, date, time, species, heads, slaughtererId, inspector, cp1…cp10 (pass/fail/na), notes (JSON), photos, verdict |
| `Findings` | id, batchCode, rphId, cpId, severity, note, status, corrective, due, closedAt |

`lib/halal-repository.js` is the only file that has to change when you move to Sheets. The pages call `getSlaughterhouses`, `getSlaughterhouse`, `getBatches`, `getBatch`, `getFindings` and `getHalalStats`.

## 6. Next steps (not built yet)
- Print a label sheet per batch.
- WhatsApp alerts to the supervisor and BPJPH contact on a rejection (reuse the qurban notification service).
- An RPH admin login for closing findings with evidence, which raises the score.
- Scheduled re-audit reminders 60 days before a certificate expires.

## References
- Fatwa MUI No. 12 of 2009 on halal slaughter certification standards
- SNI 99003:2018, halal slaughter of ruminants (SNI 99002 covers poultry)
- BPJPH Kepkaban No. 160 of 2026, guideline for the halal assurance system in ruminant and poultry slaughter
- Permentan No. 13 of 2010 on ruminant slaughterhouse requirements; Permentan No. 114 of 2014 on qurban slaughter
- BNSP Juru Sembelih Halal (Juleha) competency certification
