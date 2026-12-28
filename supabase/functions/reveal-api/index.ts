// Supabase Edge Function: reveal-api
// Generates short-lived signed URLs for revealed media ONLY when capsule is unlocked
// and trusted server time >= reveal_at.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Authentication required' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: 'Invalid session' }, 401);

    const admin = createClient(supabaseUrl, serviceKey);
    const { capsule_id, download } = await req.json();

    const { data: capsule } = await admin
      .from('capsules')
      .select('id, owner_id, status, reveal_at, deleted_at')
      .eq('id', capsule_id)
      .is('deleted_at', null)
      .single();

    if (!capsule || capsule.owner_id !== user.id) {
      return json({ error: 'Capsule not found or access denied' }, 404);
    }

    if (capsule.status !== 'unlocked' || new Date() < new Date(capsule.reveal_at)) {
      return json({ error: 'Capsule is sealed until its scheduled reveal time' }, 403);
    }

    const { data: memories, error: memErr } = await userClient.rpc('get_revealed_memories', {
      p_capsule_id: capsule_id,
    });
    if (memErr) throw memErr;

    const ttl = download ? 300 : 3600;
    const enriched = await Promise.all(
      (memories ?? []).map(async (memory: { media?: Array<{ storage_path: string; file_name: string }> }) => {
        const media = await Promise.all(
          (memory.media ?? []).map(async (m) => {
            const { data } = await admin.storage
              .from('capsule-media')
              .createSignedUrl(m.storage_path, ttl, download ? { download: m.file_name } : undefined);
            return { ...m, signed_url: data?.signedUrl ?? null };
          })
        );
        return { ...memory, media };
      })
    );

    return json({ ok: true, memories: enriched, server_time: new Date().toISOString() });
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
