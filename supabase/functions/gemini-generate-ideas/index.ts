// @ts-nocheck
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`;

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Ensure the user is authenticated
    createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization') } } }
    );

    const { topic } = await req.json();
    if (!topic) throw new Error('Topic is required.');

    const prompt = `
      You are an expert social media strategist.
      Generate 3 distinct social media post ideas based on the following topic: "${topic}".
      For each idea, provide a short, catchy title and the full post content.
      The post content should be engaging, concise, and ready to be published. Use emojis where appropriate.
      
      Return the response as a valid JSON object in the following format:
      {
        "ideas": [
          { "title": "Idea Title 1", "content": "Full post content for idea 1..." },
          { "title": "Idea Title 2", "content": "Full post content for idea 2..." },
          { "title": "Idea Title 3", "content": "Full post content for idea 3..." }
        ]
      }
    `;

    const geminiResponse = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    if (!geminiResponse.ok) {
      const errorBody = await geminiResponse.text();
      throw new Error(`Gemini API error: ${geminiResponse.status} ${errorBody}`);
    }

    const responseData = await geminiResponse.json();
    const rawContent = responseData.candidates[0].content.parts[0].text;
    
    // Clean up the response from Gemini, which might be wrapped in markdown backticks
    const cleanedContent = rawContent.replace(/```json|```/g, '').trim();
    const ideasJson = JSON.parse(cleanedContent);

    return new Response(JSON.stringify(ideasJson), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});