# SECURITY.md

## Core Security Guarantees

### 1. Owner-Blindness Before Reveal
- Even the capsule creator **cannot** read a single memory row, caption, photo, audio clip, or video before BOTH conditions hold simultaneously on the server:
  1. `capsules.status = 'unlocked'`
  2. Server clock `now() >= capsules.reveal_at`
- Enforced at **PostgreSQL RLS** (`memories_owner_select_after_reveal`, `memory_media_owner_select_after_reveal`), **Storage RLS** (`capsule_media_owner_read_after_reveal`), **RPC** (`get_revealed_memories`), and **Edge Function** (`reveal-api`).
- Draft memories are **never** visible to capsule owners even after reveal.

### 2. No Early Manual Sealing or Unlocking
- Database trigger `guard_capsule_lifecycle` rejects any client-role attempt to alter `seal_at`/`reveal_at`, set `status = 'sealed'` before `seal_at`, or set `status = 'unlocked'` before `reveal_at`.

### 3. Accountless Contributor Isolation
- Contributors never receive broad table access.
- Every contributor session receives a high-entropy opaque token (`gen_random_bytes(24)`).
- Only its **SHA-256 hash** is stored in `contributor_tokens`.
- All contributor reads/writes pass through `SECURITY DEFINER` RPCs or the `contributor-api` Edge Function, which validates token hash, ownership, deadline, 5-memory cap, 10-photo cap, mandatory photo captions, MIME types, and file sizes.

### 4. Private Identity vs Display Preference
- `contributors.real_name` is stored privately regardless of whether `display_mode` is `'real'` or `'anonymous'`.
- Revealed memory payloads only return `'Anonymous'` when `display_mode = 'anonymous'`.

### 5. Private Media Storage & Signed URLs
- Both `capsule-covers` and `capsule-media` buckets are **private**.
- Short-lived signed URLs (1 hour for viewing, 5 minutes for downloads) are minted exclusively by `reveal-api` after unlock verification.

### 6. Secrets Hygiene
- `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `CRON_SECRET` exist strictly in Edge Function server secrets — never prefixed with `VITE_` or imported into frontend code.
- Frontend uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

### 7. Deletion Recovery
- Capsule deletion performs a 30-day soft delete (`deleted_at`, `purge_after`) allowing recovery from `/settings/recovery` before irreversible purge.
