# Sprint Plan — CalorieBro (no-AI version)

## What changed vs v1
- ❌ Claude Vision removed → saves ₹150-250/mo, zero AI dependency
- ✅ Manual text input → "2 roti, 1 katori dal"
- ✅ Personal food DB → teach it once, reuse forever
- ✅ Seeded with 30 common Indian foods so day 1 doesn't suck
- ✅ Photo kept as optional visual diary (not analyzed)

## Sprint 0 — Setup (30 min, NO CODE)
See README. Accounts, Supabase schema run, Netlify init.

---

## Sprint 1 — Core logging ✅ (THIS SCAFFOLD)
**What's built**:
- `public/index.html` + `app.js` + `styles.css` — log page UI
- `lib/parser.js` — splits "2 roti, 1 katori dal" into structured entries
- `lib/supabase.js` — DB + storage client
- `netlify/functions/log-meal.js` — parses, matches against foods DB, inserts meal
- `netlify/functions/add-food.js` — teach-new-food endpoint
- Unknown food modal — when you type something new, app asks macros once, saves to DB

**Test flow**:
1. Open site → type "2 roti, 1 katori dal, 1 cup rice"
2. Seeds cover these → instant macros returned
3. Try "1 katori rajma masala" → not in seeds → modal asks macros → save → meal logs
4. Next time "rajma masala" works instantly

---

## Sprint 2 — Dashboard (next)
**Goal**: See today's meals + running totals vs goals + edit quantities.

**To build**:
- `public/dashboard.html` — meal list, totals bar, progress rings
- `netlify/functions/get-today.js` — returns today's meals + goal row
- `netlify/functions/update-meal.js` — edit/delete a meal
- `netlify/functions/get-frequent-foods.js` — top 20 foods by `times_used` → one-tap chips on log page

---

## Sprint 3 — Scheduled email report
**Goal**: 10pm IST nightly email with breakdown + 7-day sparkline + commentary.

**To build**:
- `netlify/functions/daily-report.js` — cron target (schedule already set in `netlify.toml`)
- `lib/email-template.js` — HTML email
- 7-day chart via quickchart.io (free, URL-based image) — renders in Gmail
- Commentary: rule-based first ("You hit 95% of protein 💪" / "Carbs overshot by 40g, ease up tomorrow"). No AI needed. If you want AI roast later, add one Claude call per day on the cron → ~₹3/month.

---

## Sprint 4 — Polish
- Frequent foods row on log page (tap "dal" chip instead of typing)
- Water + weight inline on dashboard
- Sunday weekly summary
- PWA manifest → install to home screen like an app
- "Repeat yesterday's dinner" one-tap
- CSV export of all meals

---

## Kill-Healthify stretch (later)
- Barcode scan via ZXing.js (browser-native, free) for packaged food
- Recipe mode: define "Mummy ki dal" as 5 ingredients, compute total, save as single food
- Voice input: hold mic, speak "two roti one dal", Whisper API transcribes
- Multi-user if Poornima wants in → add Supabase auth
