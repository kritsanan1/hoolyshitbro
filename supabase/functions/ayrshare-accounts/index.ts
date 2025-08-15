// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

interface AyrshareProfile {
  profileKey: string;
  socialNetwork: string;
  title: string;
  username?: string;
  followers?: number;
  isActive: boolean;
}

interface ErrorResponse {
  error: string;
  statusCode?: number;
  details?: any;
}

const AYRSHARE_API_URL = 'https://app.ayrshare.com/api'
const MAX_RETRIES = 3
const RETRY_DELAY_MS = 1000

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Rate limiting helper
let lastRequestTime = 0
const MIN_REQUEST_INTERVAL = 1000 // 1 second between requests

async function throttleRequest(): Promise<void> {
  const now = Date.now()
  const timeSinceLastRequest = now - lastRequestTime
  
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
    const delay = MIN_REQUEST_INTERVAL - timeSinceLastRequest
    await new Promise(resolve => setTimeout(resolve, delay))
  }
  
  lastRequestTime = Date.now()
}

async function makeAyrshareRequest(
  url: string,
  options: RequestInit,
  retryAttempt = 0
): Promise<Response> {
  await throttleRequest()
  
  try {
    const response = await fetch(url, options)
    
    // Handle rate limiting with exponential backoff
    if (response.status === 429 && retryAttempt < MAX_RETRIES) {
      const delay = Math.pow(2, retryAttempt) * RETRY_DELAY_MS
      console.log(`Rate limited, retrying in ${delay}ms (attempt ${retryAttempt + 1}/${MAX_RETRIES})`)
      await new Promise(resolve => setTimeout(resolve, delay))
      return makeAyrshareRequest(url, options, retryAttempt + 1)
    }
    
    // Handle temporary server errors
    if (response.status >= 500 && retryAttempt < MAX_RETRIES) {
      const delay = Math.pow(2, retryAttempt) * RETRY_DELAY_MS
      console.log(`Server error ${response.status}, retrying in ${delay}ms (attempt ${retryAttempt + 1}/${MAX_RETRIES})`)
      await new Promise(resolve => setTimeout(resolve, delay))
      return makeAyrshareRequest(url, options, retryAttempt + 1)
    }
    
    return response
  } catch (error) {
    // Retry network errors
    if (retryAttempt < MAX_RETRIES) {
      const delay = Math.pow(2, retryAttempt) * RETRY_DELAY_MS
      console.log(`Network error, retrying in ${delay}ms (attempt ${retryAttempt + 1}/${MAX_RETRIES})`, error)
      await new Promise(resolve => setTimeout(resolve, delay))
      return makeAyrshareRequest(url, options, retryAttempt + 1)
    }
    throw error
  }
}

function createErrorResponse(message: string, statusCode = 500, details?: any): Response {
  const errorResponse: ErrorResponse = {
    error: message,
    statusCode,
    details
  }
  
  return new Response(JSON.stringify(errorResponse), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status: statusCode,
  })
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    return createErrorResponse('Method not allowed', 405)
  }

  try {
    const AYRSHARE_API_KEY = Deno.env.get('AYRSHARE_API_KEY')
    if (!AYRSHARE_API_KEY) {
      return createErrorResponse(
        'Ayrshare API key not configured. Please set AYRSHARE_API_KEY environment variable.',
        401
      )
    }

    console.log('Fetching Ayrshare profiles...')
    
    const ayrshareResponse = await makeAyrshareRequest(`${AYRSHARE_API_URL}/profiles`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${AYRSHARE_API_KEY}`,
        'Content-Type': 'application/json',
      },
    })

    if (!ayrshareResponse.ok) {
      let errorData: any = {}
      try {
        errorData = await ayrshareResponse.json()
      } catch {
        // If response is not JSON, use status text
        errorData = { message: ayrshareResponse.statusText }
      }
      
      const errorMessage = errorData.message || `Failed to fetch profiles from Ayrshare API`
      console.error(`Ayrshare API error (${ayrshareResponse.status}):`, errorMessage)
      
      return createErrorResponse(
        errorMessage,
        ayrshareResponse.status,
        { ayrshareError: errorData }
      )
    }

    const data = await ayrshareResponse.json()
    
    // Validate response structure
    if (!data || typeof data !== 'object') {
      return createErrorResponse('Invalid response format from Ayrshare API')
    }
    
    // Ensure profiles array exists
    if (!Array.isArray(data.profiles)) {
      console.warn('No profiles array in response, creating empty array')
      data.profiles = []
    }
    
    // Add metadata to response
    const enhancedData = {
      ...data,
      fetchedAt: new Date().toISOString(),
      profileCount: data.profiles.length
    }
    
    console.log(`Successfully fetched ${data.profiles.length} Ayrshare profiles`)

    return new Response(JSON.stringify(enhancedData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
    
  } catch (error) {
    console.error('Unexpected error in ayrshare-accounts function:', error)
    
    // Determine if it's a network error, timeout, or other issue
    let errorMessage = 'An unexpected error occurred'
    let statusCode = 500
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      errorMessage = 'Network error: Unable to connect to Ayrshare API'
      statusCode = 503
    } else if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return createErrorResponse(errorMessage, statusCode, {
      timestamp: new Date().toISOString(),
      function: 'ayrshare-accounts'
    })
  }
})
