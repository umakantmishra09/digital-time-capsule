// Supabase Edge Function: capsule-lifecycle
// Triggered by Supabase Cron or external scheduler with CRON_SECRET header.
// Uses server time to seal/unlock due capsules and dispatch reveal notifications.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const cronSecret = Deno.env.get('CRON_SECRET');
    if (cronSecret && req.headers.get('x-cron-secret') !== cronSecret) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const admin = createClient(supabaseUrl, serviceKey);

    const { data: sealedCount, error: sealErr } = await admin.rpc('seal_due_capsules');
    if (sealErr) throw sealErr;

    const { data: unlockedCount, error: unlockErr } = await admin.rpc('unlock_due_capsules');
    if (unlockErr) throw unlockErr;

    // Attempt email dispatch for pending notifications if RESEND_API_KEY is configured
    const resendKey = Deno.env.get('RESEND_API_KEY');
    let emailsSent = 0;

    if (resendKey) {
      const { data: pending } = await admin
        .from('notifications')
        .select('id, recipient_email, title, message')
        .eq('email_status', 'pending')
        .not('recipient_email', 'is', null)
        .limit(25);

      for (const n of pending ?? []) {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: Deno.env.get('NOTIFICATION_FROM_EMAIL') ?? 'Digital Time Capsule <noreply@example.com>',
            to: [n.recipient_email],
            subject: n.title,
            text: n.message,
          }),
        });

        await admin
          .from('notifications')
          .update({
            email_status: res.ok ? 'sent' : 'failed',
            emailed_at: res.ok ? new Date().toISOString() : null,
          })
          .eq('id', n.id);

        if (res.ok) emailsSent++;
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        server_time: new Date().toISOString(),
        sealed_count: sealedCount ?? 0,
        unlocked_count: unlockedCount ?? 0,
        emails_sent: emailsSent,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
