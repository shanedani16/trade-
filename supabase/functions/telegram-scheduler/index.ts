import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get all enabled preferences
    const { data: prefs, error } = await supabase
      .from('telegram_preferences')
      .select('*')
      .eq('enabled', true);

    if (error) {
      console.error('Error fetching preferences:', error);
      throw error;
    }

    if (!prefs || prefs.length === 0) {
      console.log('No enabled preferences found');
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let sent = 0;

    for (const pref of prefs) {
      // Get current time in user's timezone
      const now = new Date();
      const userTime = new Intl.DateTimeFormat('en-US', {
        timeZone: pref.timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);

      // Check if current time matches morning or evening (within 15 min window)
      const currentMinutes = timeToMinutes(userTime);
      const morningMinutes = timeToMinutes(pref.morning_time);
      const eveningMinutes = timeToMinutes(pref.evening_time);

      let messageType: string | null = null;
      if (Math.abs(currentMinutes - morningMinutes) <= 14) {
        messageType = 'morning';
      } else if (Math.abs(currentMinutes - eveningMinutes) <= 14) {
        messageType = 'evening';
      }

      if (messageType) {
        console.log(`Triggering ${messageType} message for user ${pref.user_id} (tz: ${pref.timezone}, local: ${userTime})`);
        
        // Call the telegram-motivation function
        const { error: invokeError } = await supabase.functions.invoke('telegram-motivation', {
          body: { type: messageType },
        });

        if (invokeError) {
          console.error(`Failed to send ${messageType} message:`, invokeError);
        } else {
          sent++;
        }
      }
    }

    console.log(`Checked ${prefs.length} preferences, sent ${sent} messages`);

    return new Response(JSON.stringify({ success: true, checked: prefs.length, sent }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error:', error);
    const msg = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}
