-- =============================================================================
-- Digital Time Capsule — Initial Database Schema
-- Migration 001: Tables, Constraints, Indexes, and Lifecycle Guards
-- All timestamps are stored in UTC (TIMESTAMPTZ).
-- New Year 2027 edition defaults:
--   Collection Deadline: 2026-12-31 23:59:00 Asia/Kolkata = 2026-12-31T18:29:00Z
--   Reveal Time:         2027-01-01 00:00:00 Asia/Kolkata = 2026-12-31T18:30:00Z
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enum types
DO $$ BEGIN
  CREATE TYPE capsule_status AS ENUM ('collecting', 'sealed', 'unlocked', 'deleted');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE display_identity_mode AS ENUM ('real', 'anonymous');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE memory_type AS ENUM ('written', 'photo', 'voice', 'video', 'promise', 'inside_joke');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE memory_status AS ENUM ('draft', 'submitted');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE media_kind AS ENUM ('photo', 'audio', 'video');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE notification_kind AS ENUM (
    'capsule_created',
    'contributor_joined',
    'memory_submitted',
    'capsule_sealed',
    'capsule_unlocked',
    'post_reveal_memory'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  avatar_url TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. CAPSULES
CREATE TABLE IF NOT EXISTS public.capsules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_name TEXT NOT NULL CHECK (char_length(trim(owner_name)) BETWEEN 1 AND 80),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
  occasion_type TEXT NOT NULL DEFAULT 'new_year_2027'
    CHECK (occasion_type IN (
      'new_year_2027', 'birthday', 'anniversary', 'friendship', 'farewell',
      'graduation', 'wedding', 'family', 'long_distance', 'milestone', 'self_future'
    )),
  edition_label TEXT NOT NULL DEFAULT 'New Year 2027',
  theme_preset TEXT NOT NULL DEFAULT 'midnight_gold'
    CHECK (theme_preset IN ('midnight_gold', 'warm_ivory', 'autumn_amber', 'twilight_rose')),
  cover_storage_path TEXT,
  cover_preset_url TEXT,
  invitation_message TEXT NOT NULL CHECK (char_length(trim(invitation_message)) BETWEEN 5 AND 1200),
  invite_slug TEXT NOT NULL UNIQUE
    CHECK (invite_slug ~ '^[a-z0-9-]{6,48}$'),
  status capsule_status NOT NULL DEFAULT 'collecting',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  seal_at TIMESTAMPTZ NOT NULL DEFAULT '2026-12-31T18:29:00Z'::timestamptz,
  reveal_at TIMESTAMPTZ NOT NULL DEFAULT '2026-12-31T18:30:00Z'::timestamptz,
  max_memories_per_contributor SMALLINT NOT NULL DEFAULT 6 CHECK (max_memories_per_contributor BETWEEN 1 AND 20),
  allow_post_reveal_contributions BOOLEAN NOT NULL DEFAULT false,
  sealed_at TIMESTAMPTZ,
  unlocked_at TIMESTAMPTZ,
  first_opened_at TIMESTAMPTZ,
  reveal_order_seed INTEGER NOT NULL DEFAULT floor(random() * 2147483647)::int,
  deleted_at TIMESTAMPTZ,
  purge_after TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT capsules_reveal_after_seal CHECK (reveal_at >= seal_at)
);

CREATE INDEX IF NOT EXISTS idx_capsules_owner_id ON public.capsules(owner_id);
CREATE INDEX IF NOT EXISTS idx_capsules_invite_slug ON public.capsules(invite_slug);
CREATE INDEX IF NOT EXISTS idx_capsules_lifecycle ON public.capsules(status, seal_at, reveal_at) WHERE deleted_at IS NULL;

-- 3. CONTRIBUTORS
-- Note: real_name is ALWAYS stored privately regardless of display_identity_mode.
CREATE TABLE IF NOT EXISTS public.contributors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capsule_id UUID NOT NULL REFERENCES public.capsules(id) ON DELETE CASCADE,
  real_name TEXT NOT NULL CHECK (char_length(trim(real_name)) BETWEEN 1 AND 80),
  display_mode display_identity_mode NOT NULL DEFAULT 'real',
  email TEXT CHECK (email IS NULL OR email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  relationship_note TEXT CHECK (relationship_note IS NULL OR char_length(relationship_note) <= 80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contributors_capsule_id ON public.contributors(capsule_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_contributors_capsule_email_unique
  ON public.contributors(capsule_id, lower(email))
  WHERE email IS NOT NULL;

-- 4. CONTRIBUTOR TOKENS (stores SHA-256 hash only — never plaintext)
CREATE TABLE IF NOT EXISTS public.contributor_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contributor_id UUID NOT NULL REFERENCES public.contributors(id) ON DELETE CASCADE,
  capsule_id UUID NOT NULL REFERENCES public.capsules(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  token_hint TEXT NOT NULL, -- last 4 chars for UX identification only
  revoked_at TIMESTAMPTZ,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ, -- NULL = valid for archive revisit
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contributor_tokens_hash ON public.contributor_tokens(token_hash) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_contributor_tokens_contributor ON public.contributor_tokens(contributor_id);

-- 5. MEMORY PROMPTS
CREATE TABLE IF NOT EXISTS public.memory_prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_type memory_type NOT NULL,
  prompt_text TEXT NOT NULL,
  helper_text TEXT,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_memory_prompts_type ON public.memory_prompts(memory_type, sort_order) WHERE is_active = true;

-- 6. MEMORIES
CREATE TABLE IF NOT EXISTS public.memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capsule_id UUID NOT NULL REFERENCES public.capsules(id) ON DELETE CASCADE,
  contributor_id UUID NOT NULL REFERENCES public.contributors(id) ON DELETE CASCADE,
  memory_type memory_type NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'Friendship', 'Love', 'Family', 'Adventure', 'Funny moments',
    'Gratitude', 'Growth', 'Memories', 'Future', 'Other'
  )),
  title TEXT CHECK (title IS NULL OR char_length(title) <= 120),
  prompt_used TEXT,
  body TEXT CHECK (body IS NULL OR char_length(body) <= 8000),
  punchline TEXT CHECK (punchline IS NULL OR char_length(punchline) <= 600),
  promise_date TEXT CHECK (promise_date IS NULL OR char_length(promise_date) <= 60),
  memory_date DATE,
  status memory_status NOT NULL DEFAULT 'draft',
  is_post_reveal BOOLEAN NOT NULL DEFAULT false,
  submitted_at TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_memories_capsule_id ON public.memories(capsule_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_memories_contributor_id ON public.memories(contributor_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_memories_capsule_status ON public.memories(capsule_id, status) WHERE deleted_at IS NULL;

-- 7. MEMORY MEDIA
CREATE TABLE IF NOT EXISTS public.memory_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  capsule_id UUID NOT NULL REFERENCES public.capsules(id) ON DELETE CASCADE,
  contributor_id UUID NOT NULL REFERENCES public.contributors(id) ON DELETE CASCADE,
  media_type media_kind NOT NULL,
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  duration_seconds NUMERIC(6,2),
  width INTEGER,
  height INTEGER,
  caption TEXT CHECK (caption IS NULL OR char_length(caption) <= 300),
  display_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT photo_caption_required CHECK (
    media_type <> 'photo' OR (caption IS NOT NULL AND char_length(trim(caption)) >= 1)
  ),
  CONSTRAINT audio_max_duration CHECK (
    media_type <> 'audio' OR duration_seconds IS NULL OR duration_seconds <= 185
  ),
  CONSTRAINT video_max_duration CHECK (
    media_type <> 'video' OR duration_seconds IS NULL OR duration_seconds <= 65
  ),
  CONSTRAINT media_size_limit CHECK (
    (media_type = 'photo' AND size_bytes <= 10485760) OR
    (media_type = 'audio' AND size_bytes <= 15728640) OR
    (media_type = 'video' AND size_bytes <= 52428800)
  )
);

CREATE INDEX IF NOT EXISTS idx_memory_media_memory_id ON public.memory_media(memory_id, display_order);
CREATE INDEX IF NOT EXISTS idx_memory_media_capsule_id ON public.memory_media(capsule_id);

-- 8. FAVORITES (Owner only, after reveal)
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  capsule_id UUID NOT NULL REFERENCES public.capsules(id) ON DELETE CASCADE,
  memory_id UUID NOT NULL REFERENCES public.memories(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_id, memory_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_owner_capsule ON public.favorites(owner_id, capsule_id);

-- 9. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capsule_id UUID REFERENCES public.capsules(id) ON DELETE CASCADE,
  recipient_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_contributor_id UUID REFERENCES public.contributors(id) ON DELETE CASCADE,
  recipient_email TEXT,
  kind notification_kind NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  email_status TEXT NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending', 'sent', 'skipped', 'failed')),
  emailed_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(recipient_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_capsule ON public.notifications(capsule_id, created_at DESC);

-- 10. CAPSULE EVENTS (Immutable audit log — never contains memory text or media paths)
CREATE TABLE IF NOT EXISTS public.capsule_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  capsule_id UUID NOT NULL REFERENCES public.capsules(id) ON DELETE CASCADE,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('owner', 'contributor', 'system')),
  actor_id UUID,
  event_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_capsule_events_capsule ON public.capsule_events(capsule_id, created_at DESC);

-- =============================================================================
-- TRIGGERS: updated_at, auto-profile creation, limits, and NO manual early seal/unlock
-- =============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['profiles', 'capsules', 'contributors', 'memories'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Automatically create a profile row on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enforce NO manual early sealing or manual early unlocking from client roles
CREATE OR REPLACE FUNCTION public.guard_capsule_lifecycle()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  -- New Year 2027 edition locks schedule on insert for non-service roles
  IF TG_OP = 'INSERT' AND current_setting('role', true) IN ('authenticated', 'anon') THEN
    IF NEW.status <> 'collecting' THEN
      RAISE EXCEPTION 'New capsules must start in collecting status';
    END IF;
    IF NEW.occasion_type = 'new_year_2027' THEN
      NEW.seal_at := '2026-12-31T18:29:00Z'::timestamptz;
      NEW.reveal_at := '2026-12-31T18:30:00Z'::timestamptz;
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' AND current_setting('role', true) IN ('authenticated', 'anon') THEN
    -- Owners cannot alter schedule once created
    IF NEW.seal_at <> OLD.seal_at OR NEW.reveal_at <> OLD.reveal_at THEN
      RAISE EXCEPTION 'Capsule reveal schedule cannot be modified manually';
    END IF;

    -- Owners cannot manually seal or unlock before server time
    IF NEW.status = 'sealed' AND OLD.status <> 'sealed' AND now() < OLD.seal_at THEN
      RAISE EXCEPTION 'Early manual sealing is not permitted';
    END IF;
    IF NEW.status = 'unlocked' AND OLD.status <> 'unlocked' AND now() < OLD.reveal_at THEN
      RAISE EXCEPTION 'Capsule cannot be unlocked before its scheduled reveal time';
    END IF;

    -- Only allow post-reveal contributions toggle after unlock
    IF NEW.allow_post_reveal_contributions AND NOT OLD.allow_post_reveal_contributions AND OLD.status <> 'unlocked' THEN
      RAISE EXCEPTION 'Post-reveal contributions can only be enabled after unlock';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_capsule_lifecycle ON public.capsules;
CREATE TRIGGER trg_guard_capsule_lifecycle
  BEFORE INSERT OR UPDATE ON public.capsules
  FOR EACH ROW EXECUTE FUNCTION public.guard_capsule_lifecycle();

-- Enforce server-side max memories per contributor per capsule (default 5)
CREATE OR REPLACE FUNCTION public.enforce_memory_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_limit INTEGER;
  v_count INTEGER;
BEGIN
  SELECT max_memories_per_contributor INTO v_limit
  FROM public.capsules WHERE id = NEW.capsule_id;

  SELECT COUNT(*) INTO v_count
  FROM public.memories
  WHERE capsule_id = NEW.capsule_id
    AND contributor_id = NEW.contributor_id
    AND deleted_at IS NULL
    AND id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

  IF v_count >= COALESCE(v_limit, 6) THEN
    RAISE EXCEPTION 'Maximum of % memories per contributor reached for this capsule', COALESCE(v_limit, 6);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_memory_limit ON public.memories;
CREATE TRIGGER trg_enforce_memory_limit
  BEFORE INSERT ON public.memories
  FOR EACH ROW EXECUTE FUNCTION public.enforce_memory_limit();

-- Enforce max 10 photos per memory
CREATE OR REPLACE FUNCTION public.enforce_photo_limit()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_count INTEGER;
BEGIN
  IF NEW.media_type = 'photo' THEN
    SELECT COUNT(*) INTO v_count
    FROM public.memory_media
    WHERE memory_id = NEW.memory_id AND media_type = 'photo';

    IF v_count >= 10 THEN
      RAISE EXCEPTION 'Maximum of 10 photographs allowed per memory';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_photo_limit ON public.memory_media;
CREATE TRIGGER trg_enforce_photo_limit
  BEFORE INSERT ON public.memory_media
  FOR EACH ROW EXECUTE FUNCTION public.enforce_photo_limit();
