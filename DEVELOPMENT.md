# DEVELOPMENT.md

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Motion:** Motion for React (`motion/react`) with `<MotionConfig reducedMotion="user">`
- **Routing:** React Router v7
- **Validation:** Zod v4 + React Hook Form
- **Server State:** TanStack Query v5
- **Dates:** `date-fns` + `date-fns-tz` (UTC stored, `Asia/Kolkata` rendered)
- **Backend:** Supabase (Auth, PostgreSQL, Storage, Edge Functions, RLS)

## Directory Structure
```
digital-time-capsule/
├── public/images/hero-capsule.jpg
├── src/
│   ├── components/
│   │   ├── brand/         # CapsuleVisual, Starfield
│   │   ├── layout/        # SiteHeader, SiteFooter, SandboxBanner
│   │   ├── media/         # AudioPlayer, VoiceRecorder
│   │   ├── ui/            # Button, Badge, Modal, Feedback
│   │   ├── CountdownDisplay.tsx
│   │   ├── MemoryCardView.tsx
│   │   └── MemoryIcon.tsx
│   ├── context/           # AuthContext, ToastContext
│   ├── lib/               # constants, utils
│   ├── pages/             # All 26 screens mapped cleanly to routes
│   ├── schemas/           # Zod validation schemas
│   ├── services/          # supabaseClient, mediaBlobStore, sandboxStore, capsuleService
│   ├── types/             # Domain TypeScript definitions
│   ├── App.tsx
│   ├── index.css          # Tailwind v4 theme & design tokens
│   └── main.tsx
├── supabase/
│   ├── migrations/        # 001..004 SQL migrations
│   └── functions/         # capsule-lifecycle, contributor-api, reveal-api
└── .env.example
```

## Scripts
- `npm run dev` — Start local Vite dev server
- `npm run build` — TypeScript project check (`tsc -b`) + production Vite bundle
- `npm run lint` — Fast lint check with `oxlint`
- `npm run preview` — Preview built production bundle locally

## Dual-Mode Architecture
`src/services/capsuleService.ts` inspects `isSupabaseConfigured`:
- **When `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are set:** All auth, CRUD, uploads, signed URLs, and reveal queries go directly through Supabase Auth, PostgreSQL RPCs, Storage, and Edge Functions.
- **When unset:** Routes transparently to `src/services/sandboxStore.ts` + `src/services/mediaBlobStore.ts` (IndexedDB binary blobs), displaying a visible **Local Sandbox Mode** banner so no cloud connection is ever faked.

## Deployment (Vercel + Supabase)
1. Push repository to GitHub.
2. Import `digital-time-capsule/` into Vercel.
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_APP_URL` as environment variables.
4. Add SPA rewrite rule in Vercel (if using client routing): serve `index.html` for all paths.
5. Deploy Supabase migrations & Edge Functions.
