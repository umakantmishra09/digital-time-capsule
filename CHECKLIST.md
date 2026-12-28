# Development Checklist — Digital Time Capsule

## Milestone 1 — Visual Foundation
- [x] Vite + React 19 + TypeScript + Tailwind CSS v4 project structure
- [x] Exact design tokens (`#101522`, `#171E2D`, `#F5F0E6`, `#E9DFCD`, `#C9A66B`, `#806B52`)
- [x] Typography (`Playfair Display`, `Cormorant Garamond`, `DM Sans`, `Caveat`)
- [x] Bespoke hero heirloom capsule artwork (`public/images/hero-capsule.jpg`)
- [x] Reusable UI primitives (Button, Badge, Modal, Skeleton, EmptyState, Starfield, CapsuleVisual, Countdown, AudioPlayer, VoiceRecorder)
- [x] Cinematic Landing Page & How It Works page
- [x] Reduced motion support (`prefers-reduced-motion` + `<MotionConfig reducedMotion="user">`)

## Milestone 2 — Backend Foundation
- [x] Supabase client + dual-mode service facade with honest Sandbox Mode banner
- [x] SQL Migration 001: 10 normalized tables, constraints, triggers
- [x] SQL Migration 002: Strict RLS policies enforcing pre-reveal owner blindness
- [x] SQL Migration 003: Secure RPCs & scheduled seal/unlock functions (`pg_cron` ready)
- [x] SQL Migration 004: Private storage buckets & guided prompts seed
- [x] Edge Functions: `capsule-lifecycle`, `contributor-api`, `reveal-api`
- [ ] User action remaining: Add live Supabase credentials to `.env` & deploy migrations/functions

## Milestone 3 — Creator & Owner Flows
- [x] Authentication page (sign up / sign in)
- [x] Multi-step capsule creation with live cover preview & celebratory success screen
- [x] Owner Dashboard with sealed counts & optional Sandbox sample loader
- [x] Capsule Detail hub with pre-reveal privacy wall & activity timeline
- [x] Invitation Management (share templates + contributor roster without content)
- [x] Capsule Settings & 30-day Deletion Recovery Bin
- [x] Notifications Center

## Milestone 4 — Contributor Journey & Memory Studio
- [x] Personal Invitation Page (no account required)
- [x] Identity Setup (real name stored privately + real/Anonymous display choice)
- [x] 6 Memory Type selection cards with guided prompts
- [x] Photo uploader (max 10, compression, mandatory captions, reorder)
- [x] Voice recorder (`MediaRecorder`, waveform, max 3 min) + audio upload
- [x] Video uploader (max 60s, validation, preview)
- [x] Memory Preview, Draft saving, Edit/Delete before sealing, Thank-You screen
- [x] Private Continuation Link (`/continue/:token`)

## Milestone 5 — Waiting Room, Reveal & Archive
- [x] Atmospheric Waiting Room with IST countdown & animated centerpiece
- [x] Cinematic Reveal sequence (skip/replay, randomized order, no autoplay)
- [x] Living Memory Archive (gallery/timeline, filters, random discovery, post-reveal invite)
- [x] Memory Detail Viewer, Favorites, Downloads

## Milestone 6 — Finalization & Verification
- [x] Production build & TypeScript check
- [x] Complete documentation (`README.md`, `DEVELOPMENT.md`, `DATABASE.md`, `SECURITY.md`, `.env.example`)
- [x] End-to-end visual & functional verification in browser (0 console errors, 50/50 requests succeeded)
