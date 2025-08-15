// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

const AYRSHARE_API_URL = 'https://app.ayrshare.com/api'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const AYRSHARE_API_KEY = Deno.env.get('AYRSHARE_API_KEY')
    if (!AYRSHARE_API_KEY) {
      throw new Error('Ayrshare API key not found.')
    }

    const postData = await req.json()

    const ayrshareResponse = await fetch(`${AYRSHARE_API_URL}/post`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AYRSHARE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(postData),
    })

    if (!ayrshareResponse.ok) {
      const errorData = await ayrshareResponse.json()
      throw new Error(errorData.message || 'Failed to post to Ayrshare API')
    }

    const data = await ayrshareResponse.json()

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})