-- =============================================================================
-- Digital Time Capsule — Row Level Security & Privacy Policies
-- Migration 002: Enforce Owner-Blindness Pre-Reveal & Zero Unauthorized Access
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributor_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.capsule_events ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 2. CAPSULES
-- Owners manage only their own capsules. Public invite data is served strictly via RPC.
DROP POLICY IF EXISTS "capsules_select_own" ON public.capsules;
CREATE POLICY "capsules_select_own" ON public.capsules
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "capsules_insert_own" ON public.capsules;
CREATE POLICY "capsules_insert_own" ON public.capsules
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "capsules_update_own" ON public.capsules;
CREATE POLICY "capsules_update_own" ON public.capsules
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "capsules_delete_own" ON public.capsules;
CREATE POLICY "capsules_delete_own" ON public.capsules
  FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

-- 3. CONTRIBUTORS
-- Owners may see contributor roster metadata (real_name, display_mode) for their capsules.
-- Memory content is strictly separated and blocked until reveal.
DROP POLICY IF EXISTS "contributors_owner_select" ON public.contributors;
CREATE POLICY "contributors_owner_select" ON public.contributors
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.capsules c
      WHERE c.id = contributors.capsule_id
        AND c.owner_id = auth.uid()
    )
  );

-- 4. CONTRIBUTOR TOKENS
-- Completely locked down from client roles. Only SECURITY DEFINER RPCs & service_role touch this.
-- (No client policies = DENY ALL)

-- 5. MEMORY PROMPTS
DROP POLICY IF EXISTS "memory_prompts_public_read" ON public.memory_prompts;
CREATE POLICY "memory_prompts_public_read" ON public.memory_prompts
  FOR SELECT TO anon, authenticated
  USING (is_active = true);

-- 6. MEMORIES — CRITICAL OWNER-BLINDNESS POLICY
-- Even the capsule owner CANNOT SELECT a single memory row before BOTH:
--   1. capsule.status = 'unlocked'
--   2. server clock now() >= capsule.reveal_at
-- And drafts are NEVER visible to owners.
DROP POLICY IF EXISTS "memories_owner_select_after_reveal" ON public.memories;
CREATE POLICY "memories_owner_select_after_reveal" ON public.memories
  FOR SELECT TO authenticated
  USING (
    status = 'submitted'
    AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.capsules c
      WHERE c.id = memories.capsule_id
        AND c.owner_id = auth.uid()
        AND c.status = 'unlocked'
        AND c.deleted_at IS NULL
        AND now() >= c.reveal_at
    )
  );

-- 7. MEMORY MEDIA — CRITICAL OWNER-BLINDNESS POLICY
DROP POLICY IF EXISTS "memory_media_owner_select_after_reveal" ON public.memory_media;
CREATE POLICY "memory_media_owner_select_after_reveal" ON public.memory_media
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.memories m
      JOIN public.capsules c ON c.id = m.capsule_id
      WHERE m.id = memory_media.memory_id
        AND m.status = 'submitted'
        AND m.deleted_at IS NULL
        AND c.owner_id = auth.uid()
        AND c.status = 'unlocked'
        AND c.deleted_at IS NULL
        AND now() >= c.reveal_at
    )
  );

-- 8. FAVORITES — Owner only, strictly after unlock
DROP POLICY IF EXISTS "favorites_owner_all_after_reveal" ON public.favorites;
CREATE POLICY "favorites_owner_all_after_reveal" ON public.favorites
  FOR ALL TO authenticated
  USING (
    owner_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.capsules c
      WHERE c.id = favorites.capsule_id
        AND c.owner_id = auth.uid()
        AND c.status = 'unlocked'
        AND now() >= c.reveal_at
    )
  )
  WITH CHECK (
    owner_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.capsules c
      WHERE c.id = favorites.capsule_id
        AND c.owner_id = auth.uid()
        AND c.status = 'unlocked'
        AND now() >= c.reveal_at
    )
  );

-- 9. NOTIFICATIONS
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (recipient_user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_user_id = auth.uid())
  WITH CHECK (recipient_user_id = auth.uid());

-- 10. CAPSULE EVENTS
DROP POLICY IF EXISTS "capsule_events_owner_select" ON public.capsule_events;
CREATE POLICY "capsule_events_owner_select" ON public.capsule_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.capsules c
      WHERE c.id = capsule_events.capsule_id
        AND c.owner_id = auth.uid()
    )
  );
