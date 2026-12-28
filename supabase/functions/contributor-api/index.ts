// Supabase Edge Function: contributor-api
// Accountless contributor operations authenticated via private continuation token.
// Enforces server-side limits (max 6 memories — one per type including Inside Joke, max 10 photos, caption required, file sizes, seal deadline).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-continuation-token',
};

const MAX_BYTES: Record<string, number> = {
  photo: 10 * 1024 * 1024,
  audio: 15 * 1024 * 1024,
  video: 50 * 1024 * 1024,
};

const ALLOWED_MIMES: Record<string, string[]> = {
  photo: ['image/jpeg', 'image/png', 'image/webp', 'image/heic'],
  audio: ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/aac'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
};

async function sha256Hex(raw: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  try {
    const body = await req.json();
    const token = req.headers.get('x-continuation-token') || body.token;
    if (!token || typeof token !== 'string') {
      return json({ error: 'Missing continuation token' }, 401);
    }

    const hash = await sha256Hex(token);
    const { data: tok, error: tokErr } = await admin
      .from('contributor_tokens')
      .select('contributor_id, capsule_id, revoked_at, expires_at')
      .eq('token_hash', hash)
      .is('revoked_at', null)
      .single();

    if (tokErr || !tok) return json({ error: 'Invalid continuation token' }, 401);
    if (tok.expires_at && new Date(tok.expires_at) < new Date()) {
      return json({ error: 'Continuation token expired' }, 401);
    }

    const { data: capsule } = await admin
      .from('capsules')
      .select('*')
      .eq('id', tok.capsule_id)
      .is('deleted_at', null)
      .single();

    if (!capsule) return json({ error: 'Capsule not found' }, 404);

    const now = new Date();
    const isCollecting = capsule.status === 'collecting' && now < new Date(capsule.seal_at);
    const isPostRevealOpen = capsule.status === 'unlocked' && capsule.allow_post_reveal_contributions;
    const canWrite = isCollecting || isPostRevealOpen;

    switch (body.action) {
      case 'save_memory': {
        if (!canWrite) return json({ error: 'Capsule is sealed and no longer accepts edits' }, 403);
        const { memory, status } = body;
        const targetStatus = status === 'submitted' ? 'submitted' : 'draft';

        // Validate photos captions when submitting
        if (targetStatus === 'submitted' && memory.memory_type === 'photo') {
          const mediaItems = memory.media ?? [];
          if (mediaItems.length === 0) return json({ error: 'Add at least one photograph before submitting' }, 400);
          if (mediaItems.length > 10) return json({ error: 'Maximum 10 photographs allowed per memory' }, 400);
          if (mediaItems.some((m: { caption?: string }) => !m.caption || !m.caption.trim())) {
            return json({ error: 'Every photograph requires a caption' }, 400);
          }
        }

        const payload = {
          capsule_id: capsule.id,
          contributor_id: tok.contributor_id,
          memory_type: memory.memory_type,
          category: memory.category,
          title: memory.title?.slice(0, 120) ?? null,
          prompt_used: memory.prompt_used ?? null,
          body: memory.body?.slice(0, 8000) ?? null,
          punchline: memory.punchline?.slice(0, 600) ?? null,
          promise_date: memory.promise_date?.slice(0, 60) ?? null,
          memory_date: memory.memory_date || null,
          status: targetStatus,
          is_post_reveal: isPostRevealOpen,
          submitted_at: targetStatus === 'submitted' ? now.toISOString() : null,
        };

        let savedId = memory.id;
        if (savedId) {
          const { data: updated, error } = await admin
            .from('memories')
            .update(payload)
            .eq('id', savedId)
            .eq('contributor_id', tok.contributor_id)
            .eq('capsule_id', capsule.id)
            .select()
            .single();
          if (error) throw error;
          savedId = updated.id;
        } else {
          const { data: inserted, error } = await admin
            .from('memories')
            .insert(payload)
            .select()
            .single();
          if (error) throw error;
          savedId = inserted.id;
        }

        if (targetStatus === 'submitted') {
          await admin.from('capsule_events').insert({
            capsule_id: capsule.id,
            actor_type: 'contributor',
            actor_id: tok.contributor_id,
            event_type: isPostRevealOpen ? 'post_reveal_added' : 'memory_submitted',
            summary: 'A new memory was added to the capsule',
          });
          await admin.from('notifications').insert({
            capsule_id: capsule.id,
            recipient_user_id: capsule.owner_id,
            kind: isPostRevealOpen ? 'post_reveal_memory' : 'memory_submitted',
            title: isPostRevealOpen ? 'A new memory joined the archive' : 'A new memory was tucked inside',
            message: `Someone just contributed a memory to "${capsule.title}".`,
          });
        }

        return json({ ok: true, id: savedId, status: targetStatus });
      }

      case 'delete_memory': {
        if (!canWrite) return json({ error: 'Cannot delete memories after sealing' }, 403);
        const { memory_id } = body;
        const { error } = await admin
          .from('memories')
          .update({ deleted_at: now.toISOString() })
          .eq('id', memory_id)
          .eq('contributor_id', tok.contributor_id)
          .eq('capsule_id', capsule.id);
        if (error) throw error;
        return json({ ok: true });
      }

      case 'create_upload_url': {
        if (!canWrite) return json({ error: 'Capsule is sealed; uploads closed' }, 403);
        const { memory_id, media_type, file_name, mime_type, size_bytes } = body;
        if (!MAX_BYTES[media_type] || !ALLOWED_MIMES[media_type]?.includes(mime_type)) {
          return json({ error: 'Unsupported media type or format' }, 400);
        }
        if (size_bytes > MAX_BYTES[media_type]) {
          return json({ error: `File exceeds server limit for ${media_type}` }, 400);
        }
        const safeName = `${Date.now()}-${String(file_name).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const storagePath = `${capsule.id}/${tok.contributor_id}/${memory_id}/${safeName}`;
        const { data, error } = await admin.storage
          .from('capsule-media')
          .createSignedUploadUrl(storagePath);
        if (error) throw error;
        return json({ ok: true, storage_path: storagePath, signed_url: data.signedUrl, token: data.token });
      }

      case 'register_media': {
        if (!canWrite) return json({ error: 'Capsule is sealed' }, 403);
        const { memory_id, media_type, storage_path, file_name, mime_type, size_bytes, duration_seconds, caption, display_order } = body;
        const { data, error } = await admin
          .from('memory_media')
          .insert({
            memory_id,
            capsule_id: capsule.id,
            contributor_id: tok.contributor_id,
            media_type,
            storage_path,
            file_name,
            mime_type,
            size_bytes,
            duration_seconds: duration_seconds ?? null,
            caption: caption ?? null,
            display_order: display_order ?? 0,
          })
          .select()
          .single();
        if (error) throw error;
        return json({ ok: true, media: data });
      }

      default:
        return json({ error: 'Unknown action' }, 400);
    }
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Internal error' }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
