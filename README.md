<div align="center">

<img src="public/image.png" alt="LifeLink logo" width="90" />

# LifeLink: Blood Connect

### Connecting blood donors, patients and hospitals, in real time

A full-stack blood donation platform with real accounts, blood-group-aware donor search, blood camp management and hospital inventory, secured with PostgreSQL Row Level Security.

</div>

---

## 🩸 The problem

When someone urgently needs blood, families waste precious hours calling hospitals and asking around for donors. Donors don't know when or where they're needed, and hospitals have no simple way to share stock or organise camps.

**LifeLink brings all three together:** a patient posts a request and **instantly** sees compatible donors and blood banks in their city.

---

## ✨ Features

### 👤 Two account types
| Individual (donor / patient) | Hospital / Blood Bank |
|---|---|
| Request blood and find compatible donors | Manage blood stock per blood group |
| Manage a donor profile and availability | Issue blood to patients |
| Browse and register for blood camps | Organise blood donation camps |
| | See open requests (emergencies first) and fulfil them |

### 🔍 Smart blood request matching
- Post a request with **blood group, city and urgency**
- Instantly see **compatible donors** and **blood banks with stock** in your city
- Uses real **blood-group compatibility rules**: for example, O− donors appear for an A+ patient
- One-tap **Call** buttons to contact donors and banks

### 🧑‍⚕️ Donor profile
- Edit personal details and blood group
- Record your **last donation**: the app calculates **90-day eligibility** automatically
- Turn **availability** on or off; only donors who opt in appear in searches

### ⛺ Blood camps
- Hospitals **schedule camps** with a date, location and capacity
- Donors **search, register and cancel**
- **Capacity is enforced in the database**, so a camp can never be overbooked

### 🏥 Hospital dashboard & inventory
- Live **total stock** across all blood groups
- Add units and **issue blood** to patients; stock **can never go below zero**
- Open requests listed with **emergencies first**, with one-click **Fulfil**

### 🔐 Authentication & security
- Real **email + password** sign-up, login, logout and **password reset** (Supabase Auth)
- **Row Level Security (RLS) on every table**: users can only read and change their own data
- Donor search exposes **only** name, blood group, city and phone, and only for donors who opted in
- **Protected routes** for logged-in users, plus **hospital-only** pages
- Account type is **locked** after sign-up, so an individual can't turn into a hospital

---

## 🛠️ Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, React Router |
| **UI** | Tailwind CSS, shadcn/ui (Radix UI), Lucide icons |
| **State / data** | TanStack Query, React Context (auth) |
| **Forms** | React Hook Form |
| **Backend** | Supabase: PostgreSQL, Auth, Row Level Security, SQL functions |
| **Testing** | Vitest |
| **Deployment** | Vercel |

> The initial UI was prototyped with **Lovable**. I then built out the database design, security policies, business logic and features, and deployed the app.

---

## 🏗️ Architecture

```
┌──────────────────────────┐        supabase-js (HTTPS)        ┌──────────────────────────────────┐
│   React + TypeScript     │  ───────────────────────────────►  │            Supabase              │
│   (Vercel)               │  ◄───────────────────────────────  │                                  │
│                          │                                    │  Auth  → sign up, login, reset   │
│ • AuthContext (session)  │                                    │  PostgreSQL                      │
│ • ProtectedRoute guards  │                                    │   • 6 tables, RLS on all of them │
│ • TanStack Query cache   │                                    │   • triggers (profile creation,  │
│ • shadcn/ui components   │                                    │     lock account type)           │
└──────────────────────────┘                                    │   • SQL functions (donor search, │
                                                                │     compatibility, issue blood)  │
                                                                └──────────────────────────────────┘
```

### Database (`supabase/schema.sql`)
| Table | Stores |
|---|---|
| `profiles` | User details, account type, blood group, city, availability, last donation |
| `blood_requests` | Requests from patients (group, city, urgency, status) |
| `camps` | Blood camps organised by hospitals |
| `camp_registrations` | Which donor registered for which camp |
| `inventory` | Stock per blood group for each hospital |
| `distributions` | Record of blood issued to patients |

Key SQL functions: `compatible_donors`, `search_donors`, `search_blood_banks`, `distribute_blood`, `camp_has_space`. Business rules run **inside the database**, so they can't be bypassed from the browser.

---

## 🚀 Run locally

### Prerequisites
- Node.js 18+
- A free [Supabase](https://supabase.com) account

### 1. Clone and install
```bash
git clone https://github.com/Tech-DSRathore/lifelink-blood-connect.git
cd lifelink-blood-connect
npm install
```

### 2. Create the database
1. Supabase → **New project** (free plan is fine)
2. **SQL Editor → New query** → paste all of [`supabase/schema.sql`](supabase/schema.sql) → **Run**
3. **Project Settings → API** → copy the **Project URL** and the **anon public** key

### 3. Configure auth URLs
Supabase → **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:8080` (your live URL after deploying)
- **Redirect URLs:** `http://localhost:8080/**` and `https://your-site.vercel.app/**`

> For quick testing you can turn off **Authentication → Providers → Email → Confirm email**. Turn it back on before going live.

### 4. Environment variables
```bash
cp .env.example .env
```
```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

### 5. Start
```bash
npm run dev        # http://localhost:8080
```

### Deploy on Vercel
1. Import the repo at [vercel.com/new](https://vercel.com/new)
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables
3. Deploy, then add the live URL to Supabase **Site URL / Redirect URLs**

`vercel.json` is included so refreshing routes like `/dashboard` works.

---

## 🧪 Try it out (demo flow)

1. Register a **Hospital** account → **Blood Bank** → add some units → **Organize Camp** → schedule a camp
2. Register an **Individual** (another email) with blood group **O−**, city **Mumbai** → **Nearby Camps** → register
3. Register a third **Individual** → **Request Blood** for **A+** in **Mumbai** → the hospital's stock and the O− donor appear with **Call** buttons
4. Log in as the hospital again → the request is on the dashboard → **Fulfil**

---

## 📁 Project structure

```
lifelink-blood-connect/
├── supabase/
│   └── schema.sql               # Tables, RLS policies, triggers, SQL functions
├── public/                      # Favicon, robots.txt
├── src/
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── DashboardLayout.tsx
│   │   ├── ProtectedRoute.tsx   # Login + hospital-only guards
│   │   └── ui/                  # shadcn/ui components
│   ├── contexts/
│   │   └── AuthContext.tsx      # Session + profile state
│   ├── lib/
│   │   ├── supabase.ts          # Supabase client
│   │   └── types.ts             # Shared types + helpers
│   ├── pages/
│   │   ├── Index.tsx            # Landing page
│   │   ├── AuthPage.tsx         # Login / sign up
│   │   ├── ResetPassword.tsx
│   │   ├── Dashboard.tsx        # Routes to individual / hospital dashboard
│   │   ├── RequestBlood.tsx
│   │   ├── DonorProfile.tsx
│   │   ├── BloodCamps.tsx
│   │   ├── OrganizeCamp.tsx     # Hospital only
│   │   └── BloodBank.tsx        # Hospital only
│   └── App.tsx                  # Routes
├── vercel.json
└── .env.example
```

---

## 📜 Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run tests with Vitest |

---

## 🔮 Future improvements

- [ ] Email / SMS alerts to matching donors when a request is posted
- [ ] Map view of nearby blood banks and camps
- [ ] Donation history and certificates for donors
- [ ] Admin panel to verify hospital accounts
- [ ] More automated tests

---

## 👤 Author

**Dhruvrajsingh Rathore**
TE Computer Engineering student

[![GitHub](https://img.shields.io/badge/GitHub-Tech--DSRathore-181717?style=flat&logo=github)](https://github.com/Tech-DSRathore)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=flat&logo=linkedin)](https://www.linkedin.com/in/dhruvrajsingh-rathore-bb0410336/)

---

<div align="center">

🩸 *Every drop counts.* If you like this project, consider giving it a ⭐

</div>
