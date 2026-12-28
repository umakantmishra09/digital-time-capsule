# DATABASE.md

## Overview
PostgreSQL schema designed for **Digital Time Capsule** with all timestamps stored in **UTC (`TIMESTAMPTZ`)** and New Year 2027 schedule applied in `Asia/Kolkata` (IST = UTC+05:30).

| Event | IST | UTC |
|-------|-----|-----|
| Collection Deadline | Dec 31, 2026 11:59 PM IST | `2026-12-31T18:29:00Z` |
| Automatic Reveal | Jan 1, 2027 12:00 AM IST | `2026-12-31T18:30:00Z` |

## Tables (`supabase/migrations/001_initial_schema.sql`)
1. `profiles` — Mirrors `auth.users` via `handle_new_user` trigger.
2. `capsules` — Occasion, edition, theme preset, cover path, invitation note, unique `invite_slug`, lifecycle `status` (`collecting`, `sealed`, `unlocked`, `deleted`), `seal_at`, `reveal_at`, `reveal_order_seed`, soft delete (`deleted_at`, `purge_after`).
3. `contributors` — Stores `real_name` privately regardless of `display_mode` (`real` | `anonymous`), optional `email`, optional `relationship_note`.
4. `contributor_tokens` — Stores only SHA-256 `token_hash` (never plaintext tokens).
5. `memory_prompts` — Seeded guided prompts per memory type (`004_storage_and_seed.sql`).
6. `memories` — `memory_type`, `category`, `title`, `prompt_used`, `body`, `punchline`, `promise_date`, `memory_date`, `status` (`draft` | `submitted`), `is_post_reveal`. Trigger enforces max 6 memories per contributor per capsule (covering all 6 types including Inside Joke).
7. `memory_media` — Metadata only (binaries stay in private Supabase Storage). Enforces required captions on photos, max 10 photos per memory, audio ≤ 185s / 15 MB, video ≤ 65s / 50 MB.
8. `favorites` — Owner's treasured memories (allowed only after unlock).
9. `notifications` — In-app & email notification queue.
10. `capsule_events` — Immutable lifecycle audit log (never stores memory body text).

## Key Triggers & Guards
- `trg_guard_capsule_lifecycle`: Prevents client roles from modifying `seal_at`/`reveal_at`, manually sealing early, manually unlocking early, or enabling post-reveal contributions before unlock.
- `trg_enforce_memory_limit`: Server-side cap (default 6 memories per contributor per capsule — one per memory type including Inside Joke).
- `trg_enforce_photo_limit`: Server-side cap (10 photos per memory).

## Storage Buckets (`004_storage_and_seed.sql`)
- `capsule-covers` (private, 5 MB max): owner-managed folder `{owner_id}/{capsule_id}/*`.
- `capsule-media` (private, 50 MB max): folder `{capsule_id}/{contributor_id}/{memory_id}/*`. Owner read policy strictly checks `status = 'unlocked' AND now() >= reveal_at`.

## Automated Scheduling
`unlock_due_capsules()` first calls `seal_due_capsules()`, then unlocks any sealed capsules where `now() >= reveal_at`, logs events, and queues owner + contributor reveal notifications.
Run via `pg_cron`:
```sql
SELECT cron.schedule('dtc-lifecycle-tick', '* * * * *', $$SELECT public.unlock_due_capsules();$$);
```
Or invoke the `capsule-lifecycle` Edge Function on a 1-minute external cron with `x-cron-secret`.
