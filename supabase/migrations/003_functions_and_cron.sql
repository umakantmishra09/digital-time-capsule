-- =============================================================================
-- Digital Time Capsule — Secure RPCs & Scheduled Lifecycle Functions
-- Migration 003: Server-time sealing/unlocking, token-scoped contributor flows,
--                owner blind stats, and post-reveal retrieval.
-- =============================================================================

-- Helper: SHA-256 hex hash of a continuation token
CREATE OR REPLACE FUNCTION public.hash_token(p_raw_token TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT encode(digest(p_raw_token, 'sha256'), 'hex');
$$;

-- 1. Public safe capsule invitation summary (NO private memories or owner email)
CREATE OR REPLACE FUNCTION public.get_capsule_public_summary(p_slug TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cap public.capsules%ROWTYPE;
  v_contributor_count INTEGER;
  v_memory_count INTEGER;
BEGIN
  SELECT * INTO v_cap
  FROM public.capsules
  WHERE invite_slug = lower(trim(p_slug))
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COUNT(*) INTO v_contributor_count
  FROM public.contributors WHERE capsule_id = v_cap.id;

  SELECT COUNT(*) INTO v_memory_count
  FROM public.memories
  WHERE capsule_id = v_cap.id
    AND status = 'submitted'
    AND deleted_at IS NULL;

  RETURN jsonb_build_object(
    'id', v_cap.id,
    'owner_name', v_cap.owner_name,
    'title', v_cap.title,
    'occasion_type', v_cap.occasion_type,
    'edition_label', v_cap.edition_label,
    'theme_preset', v_cap.theme_preset,
    'cover_preset_url', v_cap.cover_preset_url,
    'cover_storage_path', v_cap.cover_storage_path,
    'invitation_message', v_cap.invitation_message,
    'invite_slug', v_cap.invite_slug,
    'status', v_cap.status,
    'timezone', v_cap.timezone,
    'seal_at', v_cap.seal_at,
    'reveal_at', v_cap.reveal_at,
    'max_memories_per_contributor', v_cap.max_memories_per_contributor,
    'allow_post_reveal_contributions', v_cap.allow_post_reveal_contributions,
    'contributor_count', v_contributor_count,
    'submitted_memory_count', v_memory_count,
    'server_time', now()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_capsule_public_summary(TEXT) TO anon, authenticated;

-- 2. Owner blind stats (contributor names & counts ONLY — NEVER memory content before reveal)
CREATE OR REPLACE FUNCTION public.get_owner_capsule_stats(p_capsule_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cap public.capsules%ROWTYPE;
  v_roster JSONB;
  v_total_submitted INTEGER;
  v_total_drafts INTEGER;
BEGIN
  SELECT * INTO v_cap
  FROM public.capsules
  WHERE id = p_capsule_id AND owner_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capsule not found or access denied';
  END IF;

  SELECT COALESCE(jsonb_agg(row_data ORDER BY joined_at DESC), '[]'::jsonb)
  INTO v_roster
  FROM (
    SELECT
      jsonb_build_object(
        'id', ct.id,
        'real_name', ct.real_name,
        'display_mode', ct.display_mode,
        'relationship_note', ct.relationship_note,
        'joined_at', ct.created_at,
        'submitted_count', (
          SELECT COUNT(*) FROM public.memories m
          WHERE m.contributor_id = ct.id AND m.status = 'submitted' AND m.deleted_at IS NULL
        ),
        'draft_count', (
          SELECT COUNT(*) FROM public.memories m
          WHERE m.contributor_id = ct.id AND m.status = 'draft' AND m.deleted_at IS NULL
        )
      ) AS row_data,
      ct.created_at AS joined_at
    FROM public.contributors ct
    WHERE ct.capsule_id = p_capsule_id
  ) sub;

  SELECT COUNT(*) FILTER (WHERE status = 'submitted'),
         COUNT(*) FILTER (WHERE status = 'draft')
  INTO v_total_submitted, v_total_drafts
  FROM public.memories
  WHERE capsule_id = p_capsule_id AND deleted_at IS NULL;

  RETURN jsonb_build_object(
    'contributor_count', jsonb_array_length(v_roster),
    'submitted_memory_count', COALESCE(v_total_submitted, 0),
    'draft_count', COALESCE(v_total_drafts, 0),
    'contributors', v_roster,
    'is_unlocked', (v_cap.status = 'unlocked' AND now() >= v_cap.reveal_at),
    'server_time', now()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_owner_capsule_stats(UUID) TO authenticated;

-- 3. Create accountless contributor session & return private continuation token ONCE
CREATE OR REPLACE FUNCTION public.create_contributor_session(
  p_slug TEXT,
  p_real_name TEXT,
  p_display_mode display_identity_mode DEFAULT 'real',
  p_email TEXT DEFAULT NULL,
  p_relationship_note TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cap public.capsules%ROWTYPE;
  v_contributor public.contributors%ROWTYPE;
  v_raw_token TEXT;
  v_token_hash TEXT;
BEGIN
  SELECT * INTO v_cap
  FROM public.capsules
  WHERE invite_slug = lower(trim(p_slug))
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capsule invitation not found';
  END IF;

  -- Check whether contributions are currently open
  IF NOT (
    (v_cap.status = 'collecting' AND now() < v_cap.seal_at)
    OR (v_cap.status = 'unlocked' AND v_cap.allow_post_reveal_contributions)
  ) THEN
    RAISE EXCEPTION 'This capsule is currently sealed and not accepting new contributions';
  END IF;

  INSERT INTO public.contributors (capsule_id, real_name, display_mode, email, relationship_note)
  VALUES (
    v_cap.id,
    trim(p_real_name),
    p_display_mode,
    NULLIF(lower(trim(COALESCE(p_email, ''))), ''),
    NULLIF(trim(COALESCE(p_relationship_note, '')), '')
  )
  RETURNING * INTO v_contributor;

  -- Generate high-entropy opaque continuation token
  v_raw_token := encode(gen_random_bytes(24), 'hex');
  v_token_hash := public.hash_token(v_raw_token);

  INSERT INTO public.contributor_tokens (contributor_id, capsule_id, token_hash, token_hint)
  VALUES (v_contributor.id, v_cap.id, v_token_hash, right(v_raw_token, 4));

  -- Log event & notify owner (never exposes memory content)
  INSERT INTO public.capsule_events (capsule_id, actor_type, actor_id, event_type, summary)
  VALUES (
    v_cap.id, 'contributor', v_contributor.id, 'contributor_joined',
    format('%s joined the capsule', v_contributor.real_name)
  );

  INSERT INTO public.notifications (
    capsule_id, recipient_user_id, kind, title, message
  ) VALUES (
    v_cap.id, v_cap.owner_id, 'contributor_joined',
    'Someone stepped into your capsule',
    format('%s started crafting a memory for "%s".', v_contributor.real_name, v_cap.title)
  );

  RETURN jsonb_build_object(
    'continuation_token', v_raw_token,
    'contributor', jsonb_build_object(
      'id', v_contributor.id,
      'capsule_id', v_contributor.capsule_id,
      'real_name', v_contributor.real_name,
      'display_mode', v_contributor.display_mode,
      'email', v_contributor.email,
      'relationship_note', v_contributor.relationship_note
    ),
    'capsule_slug', v_cap.invite_slug,
    'capsule_title', v_cap.title
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_contributor_session(TEXT, TEXT, display_identity_mode, TEXT, TEXT) TO anon, authenticated;

-- 4. Verify continuation token & fetch contributor's own drafts/submissions
CREATE OR REPLACE FUNCTION public.get_contributor_memories(p_raw_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_tok public.contributor_tokens%ROWTYPE;
  v_contributor public.contributors%ROWTYPE;
  v_cap public.capsules%ROWTYPE;
  v_memories JSONB;
BEGIN
  SELECT * INTO v_tok
  FROM public.contributor_tokens
  WHERE token_hash = public.hash_token(p_raw_token)
    AND revoked_at IS NULL
    AND (expires_at IS NULL OR expires_at > now());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired continuation link';
  END IF;

  UPDATE public.contributor_tokens SET last_used_at = now() WHERE id = v_tok.id;

  SELECT * INTO v_contributor FROM public.contributors WHERE id = v_tok.contributor_id;
  SELECT * INTO v_cap FROM public.capsules WHERE id = v_tok.capsule_id AND deleted_at IS NULL;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', m.id,
      'memory_type', m.memory_type,
      'category', m.category,
      'title', m.title,
      'prompt_used', m.prompt_used,
      'body', m.body,
      'punchline', m.punchline,
      'promise_date', m.promise_date,
      'memory_date', m.memory_date,
      'status', m.status,
      'is_post_reveal', m.is_post_reveal,
      'submitted_at', m.submitted_at,
      'updated_at', m.updated_at,
      'media', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', mm.id,
            'media_type', mm.media_type,
            'storage_path', mm.storage_path,
            'file_name', mm.file_name,
            'mime_type', mm.mime_type,
            'size_bytes', mm.size_bytes,
            'duration_seconds', mm.duration_seconds,
            'caption', mm.caption,
            'display_order', mm.display_order
          ) ORDER BY mm.display_order ASC
        )
        FROM public.memory_media mm WHERE mm.memory_id = m.id
      ), '[]'::jsonb)
    ) ORDER BY m.created_at ASC
  ), '[]'::jsonb)
  INTO v_memories
  FROM public.memories m
  WHERE m.contributor_id = v_contributor.id
    AND m.capsule_id = v_cap.id
    AND m.deleted_at IS NULL;

  RETURN jsonb_build_object(
    'contributor', jsonb_build_object(
      'id', v_contributor.id,
      'real_name', v_contributor.real_name,
      'display_mode', v_contributor.display_mode,
      'email', v_contributor.email,
      'relationship_note', v_contributor.relationship_note
    ),
    'capsule', jsonb_build_object(
      'id', v_cap.id,
      'title', v_cap.title,
      'owner_name', v_cap.owner_name,
      'invite_slug', v_cap.invite_slug,
      'theme_preset', v_cap.theme_preset,
      'status', v_cap.status,
      'seal_at', v_cap.seal_at,
      'reveal_at', v_cap.reveal_at,
      'max_memories_per_contributor', v_cap.max_memories_per_contributor,
      'allow_post_reveal_contributions', v_cap.allow_post_reveal_contributions,
      'can_edit', (
        (v_cap.status = 'collecting' AND now() < v_cap.seal_at)
        OR (v_cap.status = 'unlocked' AND v_cap.allow_post_reveal_contributions)
      )
    ),
    'memories', v_memories,
    'server_time', now()
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_contributor_memories(TEXT) TO anon, authenticated;

-- 5. Scheduled automatic capsule sealing (server time authoritative)
CREATE OR REPLACE FUNCTION public.seal_due_capsules()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cap RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_cap IN
    SELECT id, owner_id, title
    FROM public.capsules
    WHERE status = 'collecting'
      AND deleted_at IS NULL
      AND now() >= seal_at
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.capsules
    SET status = 'sealed', sealed_at = now()
    WHERE id = v_cap.id;

    INSERT INTO public.capsule_events (capsule_id, actor_type, event_type, summary)
    VALUES (v_cap.id, 'system', 'capsule_sealed', 'Capsule automatically sealed at collection deadline');

    INSERT INTO public.notifications (
      capsule_id, recipient_user_id, kind, title, message
    ) VALUES (
      v_cap.id, v_cap.owner_id, 'capsule_sealed',
      'Your capsule is now sealed',
      format('"%s" has closed its doors. The reveal is moments away.', v_cap.title)
    );

    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- 6. Scheduled automatic capsule unlocking (server time authoritative)
CREATE OR REPLACE FUNCTION public.unlock_due_capsules()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cap RECORD;
  v_ct RECORD;
  v_count INTEGER := 0;
BEGIN
  -- First ensure anything past seal_at is sealed cleanly
  PERFORM public.seal_due_capsules();

  FOR v_cap IN
    SELECT id, owner_id, title
    FROM public.capsules
    WHERE status = 'sealed'
      AND deleted_at IS NULL
      AND now() >= reveal_at
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.capsules
    SET status = 'unlocked', unlocked_at = now()
    WHERE id = v_cap.id;

    INSERT INTO public.capsule_events (capsule_id, actor_type, event_type, summary)
    VALUES (v_cap.id, 'system', 'capsule_unlocked', 'Capsule automatically unlocked at scheduled reveal time');

    INSERT INTO public.notifications (
      capsule_id, recipient_user_id, kind, title, message
    ) VALUES (
      v_cap.id, v_cap.owner_id, 'capsule_unlocked',
      'Your time capsule is ready to open',
      format('The wait is over. "%s" is unlocked and waiting for you.', v_cap.title)
    );

    -- Queue reveal notification for contributors who provided an email
    FOR v_ct IN
      SELECT id, real_name, email FROM public.contributors
      WHERE capsule_id = v_cap.id AND email IS NOT NULL
    LOOP
      INSERT INTO public.notifications (
        capsule_id, recipient_contributor_id, recipient_email, kind, title, message
      ) VALUES (
        v_cap.id, v_ct.id, v_ct.email, 'capsule_unlocked',
        format('"%s" has been unlocked', v_cap.title),
        format('Hi %s, the capsule you contributed to has opened!', v_ct.real_name)
      );
    END LOOP;

    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- 7. Revealed memories retrieval with deterministic randomized order
CREATE OR REPLACE FUNCTION public.get_revealed_memories(p_capsule_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_cap public.capsules%ROWTYPE;
  v_memories JSONB;
BEGIN
  SELECT * INTO v_cap
  FROM public.capsules
  WHERE id = p_capsule_id
    AND owner_id = auth.uid()
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Capsule not found or access denied';
  END IF;

  -- Double-gate: both status AND trusted server time
  IF v_cap.status <> 'unlocked' OR now() < v_cap.reveal_at THEN
    RAISE EXCEPTION 'This capsule is still sealed until %', v_cap.reveal_at;
  END IF;

  IF v_cap.first_opened_at IS NULL THEN
    UPDATE public.capsules SET first_opened_at = now() WHERE id = v_cap.id;
    INSERT INTO public.capsule_events (capsule_id, actor_type, actor_id, event_type, summary)
    VALUES (v_cap.id, 'owner', auth.uid(), 'reveal_viewed', 'Owner opened the capsule reveal');
  END IF;

  SELECT COALESCE(jsonb_agg(item ORDER BY sort_hash), '[]'::jsonb)
  INTO v_memories
  FROM (
    SELECT
      md5(m.id::text || ':' || v_cap.reveal_order_seed::text) AS sort_hash,
      jsonb_build_object(
        'id', m.id,
        'memory_type', m.memory_type,
        'category', m.category,
        'title', m.title,
        'prompt_used', m.prompt_used,
        'body', m.body,
        'punchline', m.punchline,
        'promise_date', m.promise_date,
        'memory_date', m.memory_date,
        'is_post_reveal', m.is_post_reveal,
        'submitted_at', m.submitted_at,
        'display_author', CASE WHEN ct.display_mode = 'anonymous' THEN 'Anonymous' ELSE ct.real_name END,
        'is_anonymous', (ct.display_mode = 'anonymous'),
        'is_favorite', EXISTS (
          SELECT 1 FROM public.favorites f
          WHERE f.owner_id = auth.uid() AND f.memory_id = m.id
        ),
        'media', COALESCE((
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', mm.id,
              'media_type', mm.media_type,
              'storage_path', mm.storage_path,
              'file_name', mm.file_name,
              'mime_type', mm.mime_type,
              'size_bytes', mm.size_bytes,
              'duration_seconds', mm.duration_seconds,
              'caption', mm.caption,
              'display_order', mm.display_order
            ) ORDER BY mm.display_order ASC
          )
          FROM public.memory_media mm WHERE mm.memory_id = m.id
        ), '[]'::jsonb)
      ) AS item
    FROM public.memories m
    JOIN public.contributors ct ON ct.id = m.contributor_id
    WHERE m.capsule_id = v_cap.id
      AND m.status = 'submitted'
      AND m.deleted_at IS NULL
  ) sub;

  RETURN v_memories;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_revealed_memories(UUID) TO authenticated;

-- 8. Soft delete & 30-day recovery
CREATE OR REPLACE FUNCTION public.soft_delete_capsule(p_capsule_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.capsules
  SET deleted_at = now(),
      purge_after = now() + interval '30 days'
  WHERE id = p_capsule_id AND owner_id = auth.uid() AND deleted_at IS NULL;

  INSERT INTO public.capsule_events (capsule_id, actor_type, actor_id, event_type, summary)
  VALUES (p_capsule_id, 'owner', auth.uid(), 'deleted', 'Capsule moved to recovery bin (30 days)');
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_capsule(p_capsule_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.capsules
  SET deleted_at = NULL,
      purge_after = NULL
  WHERE id = p_capsule_id AND owner_id = auth.uid() AND deleted_at IS NOT NULL;

  INSERT INTO public.capsule_events (capsule_id, actor_type, actor_id, event_type, summary)
  VALUES (p_capsule_id, 'owner', auth.uid(), 'restored', 'Capsule restored from recovery bin');
END;
$$;

GRANT EXECUTE ON FUNCTION public.soft_delete_capsule(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_capsule(UUID) TO authenticated;

-- Note: Enable pg_cron in Supabase Dashboard (Database -> Extensions -> pg_cron)
-- and run the following schedule once enabled:
-- SELECT cron.schedule('dtc-lifecycle-tick', '* * * * *', $$SELECT public.unlock_due_capsules();$$);
