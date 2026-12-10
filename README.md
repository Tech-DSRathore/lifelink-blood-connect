# LifeLink — Blood Connect

A blood-donation platform that connects **donors**, **patients** and **hospitals / blood banks**.

- **Real accounts**: email + password sign-up, login, logout, password reset (Supabase Auth)
- **Two account types**: Individual (donor / patient) and Hospital / Blood Bank
- **Request blood**: post a request and instantly see compatible donors and blood banks in your city (with blood-group compatibility, e.g. O− donors show up for A+ patients)
- **Donor profile**: edit details, record last donation (90-day eligibility is calculated), switch availability on/off
- **Blood camps**: hospitals schedule camps; donors search, register and cancel; capacity is enforced
- **Blood bank inventory**: hospitals manage stock per blood group and issue blood to patients (stock can never go below zero)
- **Hospital dashboard**: live stock total, open requests (emergencies first), one-click "Fulfil"
- **Security**: Row Level Security on every table: users only see their own data; donor search exposes only name, blood group, city and phone of donors who opted in

**Tech:** React 18 + TypeScript + Vite + Tailwind + shadcn/ui · Supabase (PostgreSQL + Auth) · TanStack Query

---

## Setup (about 10 minutes)

### 1. Create the database
1. Go to <https://supabase.com> → sign in → **New project** (the free plan is fine).
2. When it's ready open **SQL Editor → New query**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   You should see "Success. No rows returned".
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon public** key.

### 2. Configure auth URLs
In Supabase **Authentication → URL Configuration**:
- **Site URL**: `http://localhost:8080` while developing (change it to your live URL after deploying)
- **Redirect URLs**: add `http://localhost:8080/**` and later `https://your-site.vercel.app/**`

> For quick testing you can turn off **Authentication → Providers → Email → Confirm email** so new users can log in without clicking the email link. Turn it back on before going live.

### 3. Run locally
```bash
git clone https://github.com/Tech-DSRathore/lifelink-blood-connect.git
cd lifelink-blood-connect
npm install
cp .env.example .env        # then paste your URL and anon key into .env
npm run dev                 # opens http://localhost:8080
```

### 4. Deploy (Vercel)
1. Import the GitHub repo on <https://vercel.com/new>.
2. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Deploy, then add the live URL to Supabase **Site URL / Redirect URLs** (step 2).

`vercel.json` (Vercel) and `public/_redirects` (Netlify) are included so page refreshes on routes like `/dashboard` work.

---

## Try it out
1. Register a **Hospital** account → go to **Blood Bank** → add some units → **Organize Camp** → schedule a camp.
2. Register an **Individual** account (another email) with blood group O− and city Mumbai → **Nearby Camps** → register.
3. Register a third Individual → **Request Blood** for A+ in Mumbai → the hospital's stock and the O− donor appear with **Call** buttons.
4. Log in as the hospital again → the request appears on the dashboard → **Fulfil**.

## Project structure
```
supabase/schema.sql          tables, security policies, triggers, search functions
src/lib/supabase.ts          Supabase client
src/lib/types.ts             shared types + helpers
src/contexts/AuthContext.tsx session + profile state
src/components/ProtectedRoute.tsx  login / hospital-only guards
src/pages/                   all screens
```

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | start dev server |
| `npm run build` | production build into `dist/` |
| `npm run lint` | ESLint |
| `npm test` | Vitest |
