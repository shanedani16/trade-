import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const TELEGRAM_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN');
    if (!TELEGRAM_BOT_TOKEN) throw new Error('TELEGRAM_BOT_TOKEN is not configured');

    const TELEGRAM_CHAT_ID = Deno.env.get('TELEGRAM_CHAT_ID');
    if (!TELEGRAM_CHAT_ID) throw new Error('TELEGRAM_CHAT_ID is not configured');

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY is not configured');

    // Determine message type from body or default
    let messageType = 'morning';
    try {
      const body = await req.json();
      if (body?.type) messageType = body.type;
    } catch {
      // No body or invalid JSON, use default
    }

    const isMorning = messageType === 'morning';

    const systemPrompt = `You are a motivational coach for traders. Generate a short, powerful motivational message (3-5 sentences max). 
${isMorning 
  ? 'This is a MORNING message to start the trading day. Focus on discipline, preparation, setting intentions, and staying focused. Include a mix of trading wisdom and general life motivation.' 
  : 'This is an EVENING message to end the trading day. Focus on reflection, gratitude, learning from the day, and resting well. Include a mix of trading psychology and general inspiration.'}
Use relevant emojis. Make it feel personal and warm. End with a short actionable tip or quote.`;

    console.log(`Generating ${messageType} motivational message...`);

    // Generate AI message
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-lite',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Generate a ${isMorning ? 'morning' : 'evening'} motivational message for today.` }
        ],
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI gateway error:', aiResponse.status, errorText);
      throw new Error(`AI gateway error [${aiResponse.status}]: ${errorText}`);
    }

    const aiData = await aiResponse.json();
    const motivationalMessage = aiData.choices?.[0]?.message?.content;

    if (!motivationalMessage) {
      throw new Error('No message content received from AI');
    }

    const header = isMorning ? '🌅 Good Morning, Trader!' : '🌙 Good Evening, Trader!';
    const fullMessage = `${header}\n\n${motivationalMessage}`;

    console.log('Sending message to Telegram...');

    // Send via Telegram Bot API
    const telegramResponse = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: fullMessage,
          parse_mode: 'Markdown',
        }),
      }
    );

    const telegramData = await telegramResponse.json();

    if (!telegramResponse.ok) {
      console.error('Telegram API error:', JSON.stringify(telegramData));
      throw new Error(`Telegram API error [${telegramResponse.status}]: ${JSON.stringify(telegramData)}`);
    }

    console.log('Message sent successfully!');

    return new Response(
      JSON.stringify({ success: true, message: 'Motivational message sent!', type: messageType }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
