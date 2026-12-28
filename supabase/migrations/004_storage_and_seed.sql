-- =============================================================================
-- Digital Time Capsule — Private Storage Buckets & Guided Prompts Seed
-- Migration 004
-- =============================================================================

-- Private buckets (no public URLs — all access via short-lived signed URLs)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'capsule-covers',
    'capsule-covers',
    false,
    5242880, -- 5 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic']
  ),
  (
    'capsule-media',
    'capsule-media',
    false,
    52428800, -- 50 MB (video cap; photo/audio enforced smaller in app & Edge Function)
    ARRAY[
      'image/jpeg', 'image/png', 'image/webp', 'image/heic',
      'audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/aac',
      'video/mp4', 'video/webm', 'video/quicktime'
    ]
  )
ON CONFLICT (id) DO NOTHING;

-- Capsule covers: owner can upload/read/delete their own cover folder: {owner_id}/{capsule_id}/*
DROP POLICY IF EXISTS "capsule_covers_owner_manage" ON storage.objects;
CREATE POLICY "capsule_covers_owner_manage" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'capsule-covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'capsule-covers'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Capsule media: STRICT OWNER-BLINDNESS
-- Path format: {capsule_id}/{contributor_id}/{memory_id}/{filename}
-- Even the capsule owner CANNOT read objects in capsule-media until capsule is unlocked AND now() >= reveal_at.
-- Uploads from accountless contributors go through Edge Function signed upload URLs (service_role).
DROP POLICY IF EXISTS "capsule_media_owner_read_after_reveal" ON storage.objects;
CREATE POLICY "capsule_media_owner_read_after_reveal" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'capsule-media'
    AND EXISTS (
      SELECT 1 FROM public.capsules c
      WHERE c.id::text = (storage.foldername(name))[1]
        AND c.owner_id = auth.uid()
        AND c.status = 'unlocked'
        AND c.deleted_at IS NULL
        AND now() >= c.reveal_at
    )
  );

-- =============================================================================
-- Seed guided prompts for all 6 memory types
-- =============================================================================

DELETE FROM public.memory_prompts;

INSERT INTO public.memory_prompts (memory_type, prompt_text, helper_text, sort_order) VALUES
  -- Written message
  ('written', 'What is one moment with this person you will never forget?', 'Paint the scene — the light, the sound, how you felt.', 1),
  ('written', 'What have you always wanted to tell them, but never found the right moment?', 'Speak directly to them, like a handwritten letter.', 2),
  ('written', 'What makes this person quietly irreplaceable in your life?', 'Small habits, kindnesses, and ways they show up.', 3),
  ('written', 'If they read this on a hard day, what should they remember?', 'Offer warmth, truth, and reassurance.', 4),

  -- Photograph memory
  ('photo', 'What is happening in this photograph?', 'Describe the moment just before or after the shutter clicked.', 1),
  ('photo', 'Why does this moment still matter to you?', 'Tell the story hiding behind the frame.', 2),
  ('photo', 'What do you remember most vividly about that day?', 'A song playing, the weather, someone laughing.', 3),

  -- Voice message
  ('voice', 'What would you like them to hear in your own voice?', 'A laugh, a wish, or words that carry more warmth spoken aloud.', 1),
  ('voice', 'Is there something you find difficult to express through text?', 'Take a breath and say it simply — up to 3 minutes.', 2),
  ('voice', 'Leave them a greeting for the year ahead.', 'Imagine them listening late at night on New Year''s.', 3),

  -- Video memory
  ('video', 'Share a short glimpse of a memory or message straight from the heart.', 'Keep it real, unpolished, and under 60 seconds.', 1),
  ('video', 'Capture a place, a smile, or a toast meant just for them.', 'Motion holds atmosphere that words alone cannot.', 2),

  -- Future promise
  ('promise', 'What do you promise to do together next?', 'A trip, a late-night drive, a tradition to keep alive.', 1),
  ('promise', 'Where should you both be in five years?', 'Write a gentle pact to revisit together.', 2),
  ('promise', 'What will you always protect about your bond?', 'Something steady no matter how seasons change.', 3),

  -- Inside joke
  ('inside_joke', 'What is the story behind this joke?', 'Walk through the absurdity that started it all.', 1),
  ('inside_joke', 'Would anyone else understand it?', 'Celebrate the secret language only the two of you share.', 2),
  ('inside_joke', 'What single word instantly makes you both burst out laughing?', 'Drop the cue first, then tell the legend behind it.', 3);
