# Digital Time Capsule

> *“Some moments deserve to stay forever.”*

A place where people leave pieces of themselves for someone to discover later.

**Digital Time Capsule** is a complete, emotionally crafted full-stack web application built with **React + TypeScript + Vite + Tailwind CSS v4 + Motion + Supabase**. It debuts with the **New Year 2027 Edition** (`Asia/Kolkata` IST):

- **Collection Deadline:** December 31, 2026 · 11:59 PM IST (`2026-12-31T18:29:00Z`)
- **Automatic Reveal:** January 1, 2027 · 12:00 AM IST (`2026-12-31T18:30:00Z`)

## Features Implemented

### Public & Storytelling
- Cinematic **Landing Page** with live New Year 2027 IST countdown, heirloom visual hero, interactive 6-memory-type preview, privacy promise, and evergreen edition roadmap.
- **How It Works** editorial guide detailing creator & contributor flows.

### Capsule Creator / Owner
- Account registration & login (Supabase Auth; honest Local Sandbox Mode fallback when `.env` is unset).
- Multi-step **Capsule Creation** with live cover preview, 4 curated theme presets, custom cover photo upload with compression, auto-generated customizable invitation message, and celebratory creation success screen.
- **Owner Dashboard** with sealed counts, contributor counts, recovery bin link, and quick navigation.
- **Strict Pre-Reveal Owner Blindness:** Before unlock, owners can only view contributor names, display preferences, and submission counts — never memory text, captions, photos, audio, or video. Enforced both in PostgreSQL RLS / RPCs and in the Sandbox Store.
- **Invitation Management** with one-click copy, WhatsApp & Email share templates, and contributor roster.
- **Capsule Settings** (edit metadata/theme/cover/message, enable post-reveal contributions after unlock, locked schedule notice) and **30-day Soft Delete & Recovery**.
- **Notifications Center** (in-app updates + mark-all-read).

### Accountless Contributor Experience
- Personal **Invitation Page** — zero registration or password required.
- **Identity Setup** — real name stored privately, choice of displaying real name or `Anonymous`, optional relationship note & email for reveal alerts.
- **Memory Creation Studio** with 6 tactile memory types:
  1. Written Message
  2. Photograph Memory (up to 10 photos, mandatory captions, compression, reordering)
  3. Voice Message (live browser `MediaRecorder` with waveform + max 3 min + audio upload)
  4. Video Memory (upload max 60s + preview)
  5. Future Promise (optional target date)
  6. Inside Joke (story & punchline)
- Optional guided prompts per type, 10 predefined categories, memory date picker.
- Full **Preview Mode**, **Save Draft**, **Edit/Delete before sealing**, **Thank-You Confirmation**, and **Private Continuation Links** (`/continue/:token`).

### Lifecycle, Cinematic Reveal & Living Archive
- **Atmospheric Waiting Room** (deep midnight navy `#101522`, starfield, floating brass-and-glass centerpiece, live IST countdown).
- **Cinematic Reveal Sequence** (opening animation, expanding golden aura, emotional welcome, randomized gift-by-gift unfolding, skip & replay controls, zero autoplaying media).
- **Living Memory Archive** (Gallery & Timeline views, category & contributor filters, Surprise Me random memory discovery, Favorites, individual Memory Detail Viewer, file & letter downloads, post-reveal contributions).

## Quick Start

```bash
cd digital-time-capsule
npm install
npm run dev
```

Without Supabase credentials in `.env`, the app automatically runs in **Local Sandbox Mode** (clearly indicated in a top banner) using `localStorage` + `IndexedDB` so you can record real audio, upload real photos/videos, enforce every privacy rule, and click **“Load Sample Capsules”** on the Dashboard to preview both a sealed New Year 2027 capsule and an unlocked Sample Reveal.

## Connecting Supabase (Live Cloud Mode)

1. Create a free Supabase project at https://supabase.com.
2. Copy `.env.example` to `.env` and set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Run the 4 SQL migrations in order via Supabase SQL Editor (or `supabase db push`):
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_and_security.sql`
   - `supabase/migrations/003_functions_and_cron.sql`
   - `supabase/migrations/004_storage_and_seed.sql`
4. Deploy the Edge Functions:
   - `supabase/functions/capsule-lifecycle`
   - `supabase/functions/contributor-api`
   - `supabase/functions/reveal-api`
5. Enable `pg_cron` (or configure an external cron ping) to call `unlock_due_capsules()` every minute.
6. Optional email notifications: set `RESEND_API_KEY`, `NOTIFICATION_FROM_EMAIL`, and `CRON_SECRET` in Supabase Edge Function secrets.

## Free-Tier Limits to Keep in Mind
- **Supabase Free Tier:** 500 MB database, 1 GB file storage, 5 GB egress/month, projects pause after 7 days of inactivity.
- **Recommended MVP caps:** Photos compressed client-side (<1 MB typical), videos capped at 60s / 50 MB, audio capped at 3 min / 15 MB.

## Project Documentation
- [DEVELOPMENT.md](DEVELOPMENT.md) — Architecture, scripts, deployment guide
- [DATABASE.md](DATABASE.md) — Schema, relationships, RPCs, storage buckets
- [SECURITY.md](SECURITY.md) — RLS, owner-blindness guarantees, continuation tokens
- [CHECKLIST.md](CHECKLIST.md) — Milestone verification checklist
