# CalorieBro — Your Healthify Replacement

Personal calorie tracker. Type what you ate, get macros, nightly email report.

**No AI subscription. No monthly fees. You own the data.**

## Stack
- **Frontend**: Vanilla HTML/CSS/JS → Netlify static hosting
- **Backend**: Netlify Functions (serverless)
- **Database**: Supabase (Postgres + Storage)
- **Email**: Resend (3000/mo free)
- **Scheduler**: Netlify Scheduled Functions (cron at 10pm IST)

**Running cost: ₹0/month.**

## How it works

1. **You type** `2 roti, 1 katori dal, 1 cup rice`
2. Parser splits it, looks up each food in **your personal DB**
3. **Seeded** with 30 common Indian foods — works on day 1
4. Hit an unknown food? App asks macros **once**, saves forever
5. After 2 weeks your DB covers 90% of your diet — logging takes 10 seconds
6. **10pm IST every day**: email with today's breakdown + 7-day trend + commentary

## Setup (Sprint 0 — 30 min)

### 1. Accounts needed (all free)
- Netlify → https://netlify.com
- Supabase → https://supabase.com
- Resend → https://resend.com

### 2. Supabase setup
1. Create new project (pick Mumbai region for latency)
2. Go to **SQL editor** → paste & run `docs/schema.sql`
3. Go to **Storage** → create bucket named `meal-photos` (public)
4. From **Settings → API** grab:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (not anon — we need write access)
5. Update your email:
   ```sql
   update daily_goals set email = 'your@email.com' where id = 1;
   ```

### 3. Resend setup
Sign up, verify sending domain (or use `onboarding@resend.dev` for dev). Grab `RESEND_API_KEY`.

### 4. Local install
```bash
cd calorie-tracker
npm install
cp .env.example .env
# Fill in .env with your keys
```

### 5. Deploy
```bash
npm install -g netlify-cli
netlify login
netlify init
netlify env:import .env
netlify deploy --prod
```

Bookmark the URL on phone home screen.

---

## Directory structure
```
calorie-tracker/
├── public/                    # Static frontend
│   ├── index.html             ✅ Log meal page
│   ├── app.js                 ✅
│   └── styles.css             ✅
├── netlify/functions/         # Serverless backend
│   ├── log-meal.js            ✅ Sprint 1
│   ├── add-food.js            ✅ Sprint 1
│   ├── get-today.js           ⬜ Sprint 2
│   ├── update-meal.js         ⬜ Sprint 2
│   └── daily-report.js        ⬜ Sprint 3
├── lib/
│   ├── parser.js              ✅ Text → structured meal
│   └── supabase.js            ✅ DB client
└── docs/
    ├── schema.sql             ✅ Run once in Supabase
    └── SPRINT_PLAN.md
```

## What's next
After Sprint 0 + 1 deploys and works → tell Claude Code: **"build Sprint 2"** using `docs/SPRINT_PLAN.md` as context.
