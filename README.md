# MacroKey Dashboard

Web-based macro keyboard monitoring and configuration system.

## Stack

- **Frontend**: Next.js 14 + Tailwind CSS + Space Mono / DM Sans fonts
- **3D**: React Three Fiber (mount point ready in KeyboardModel.tsx)
- **Backend**: Next.js API Route Handlers
- **Database**: PostgreSQL via Supabase
- **Auth**: Supabase Auth (email/password)
- **Realtime**: Supabase Realtime (press events)
- **Charts**: Recharts (press count bars)
- **Deploy**: Vercel (web) + local Python bridge

---

## Setup

### 1. Supabase database

1. Create a new project at https://supabase.com
2. Go to **SQL Editor** and run the full contents of `supabase/schema.sql`
3. This creates all tables, RLS policies, triggers, and views automatically

### 2. Environment variables

```bash
cp .env.example .env.local
```

Fill in your values from Supabase dashboard → Settings → API:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `BRIDGE_API_KEY` — generate with: `openssl rand -hex 32`

### 3. Install and run

```bash
npm install
npm run dev
```

Open http://localhost:3000 — you'll see the login page.

---

## Project structure

```
src/
├── app/
│   ├── login/page.tsx          # Login + register page
│   ├── dashboard/page.tsx      # Main dashboard (data fetching)
│   └── api/
│       ├── buttons/route.ts    # GET + PATCH button configs
│       ├── knob/route.ts       # GET + PATCH knob config
│       ├── profiles/route.ts   # GET + POST + PATCH + DELETE profiles
│       └── events/route.ts     # POST (Python bridge) + GET press counts
├── components/dashboard/
│   ├── Navbar.tsx              # Top nav with profile switcher
│   ├── KeyboardModel.tsx       # Key grid + Three.js mount point
│   ├── ActivityLog.tsx         # Color-coded live log
│   └── ConfigPanel.tsx         # Button rows + knob + press chart
├── lib/
│   └── supabase.ts             # Supabase browser client
└── types/
    └── database.ts             # TypeScript types for all tables
```

---

## Python bridge API

The Python bridge POSTs to your web API when a button is pressed:

```
POST /api/events
Headers: x-api-key: <BRIDGE_API_KEY>
Body: { "user_id": "...", "profile_id": "...", "button_index": 3 }

Response: { "success": true, "shortcut": "Ctrl+C" }
```

`button_index` values:
- `1–9` → physical buttons
- `10` → knob press
- `11` → knob clockwise (log only, no shortcut returned)
- `12` → knob counter-clockwise (log only)

The bridge receives the mapped shortcut back in the response and executes it locally using `pyautogui` or `keyboard` library.

---

## Adding Three.js 3D model

In `KeyboardModel.tsx`, replace the `{/* Three.js mounts here */}` comment with:

```tsx
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

<Canvas camera={{ position: [0, 2, 4] }}>
  <ambientLight intensity={0.5} />
  <pointLight position={[2, 2, 2]} color="#00d4c8" intensity={1} />
  <KeyboardMesh activeBtn={activeBtn} />
  <OrbitControls enableZoom={false} />
</Canvas>
```

---

## Database schema summary

| Table | Purpose |
|---|---|
| `users` | Mirror of Supabase Auth users |
| `profiles` | Named layouts per user (Gaming, Editing, etc.) |
| `button_configs` | One row per button (1–9) per profile |
| `knob_configs` | One row per profile (CW, CCW, press actions) |
| `press_events` | Analytics — every button press logged |

Views:
- `full_layout` — joins profile + buttons + knob in one query
- `press_counts` — aggregated press count per button per profile
