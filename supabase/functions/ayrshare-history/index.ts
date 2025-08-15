// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

interface AyrsharePost {
  id: string;
  post: string;
  platforms: string[];
  status: 'success' | 'scheduled' | 'error' | 'pending';
  publishedDate?: string;
  scheduleDate?: string;
  createdDate: string;
  clicks?: number;
  errors?: string[];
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

function parseQueryParams(url: string): URLSearchParams {
  const urlObj = new URL(url)
  return urlObj.searchParams
}

function filterHistoryByPlatform(history: AyrsharePost[], platform?: string): AyrsharePost[] {
  if (!platform) return history
  
  return history.filter(post => 
    post.platforms && post.platforms.some(p => 
      p.toLowerCase() === platform.toLowerCase()
    )
  )
}

function paginateHistory(
  history: AyrsharePost[], 
  limit?: number, 
  offset?: number
): { data: AyrsharePost[], hasMore: boolean, total: number } {
  const total = history.length
  const startIndex = offset || 0
  const endIndex = limit ? startIndex + limit : total
  
  return {
    data: history.slice(startIndex, endIndex),
    hasMore: endIndex < total,
    total
  }
}

function enhanceHistoryData(history: AyrsharePost[]): any {
  const stats = {
    total: history.length,
    published: history.filter(p => p.status === 'success').length,
    scheduled: history.filter(p => p.status === 'scheduled').length,
    failed: history.filter(p => p.status === 'error').length,
    pending: history.filter(p => p.status === 'pending').length,
  }

  const platformBreakdown = history.reduce((acc, post) => {
    if (post.platforms) {
      post.platforms.forEach(platform => {
        acc[platform] = (acc[platform] || 0) + 1
      })
    }
    return acc
  }, {} as Record<string, number>)

  const recentActivity = history
    .filter(p => p.publishedDate || p.createdDate)
    .sort((a, b) => {
      const dateA = new Date(a.publishedDate || a.createdDate).getTime()
      const dateB = new Date(b.publishedDate || b.createdDate).getTime()
      return dateB - dateA
    })
    .slice(0, 10)

  return {
    stats,
    platformBreakdown,
    recentActivity: recentActivity.map(p => ({
      id: p.id,
      status: p.status,
      platforms: p.platforms,
      date: p.publishedDate || p.createdDate,
      preview: p.post.substring(0, 100) + (p.post.length > 100 ? '...' : '')
    }))
  }
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    return createErrorResponse('Method not allowed. Use GET to fetch post history.', 405)
  }

  try {
    const AYRSHARE_API_KEY = Deno.env.get('AYRSHARE_API_KEY')
    if (!AYRSHARE_API_KEY) {
      return createErrorResponse(
        'Ayrshare API key not configured. Please set AYRSHARE_API_KEY environment variable.',
        401
      )
    }

    // Parse query parameters
    const queryParams = parseQueryParams(req.url)
    const platform = queryParams.get('platform') || undefined
    const limit = queryParams.get('limit') ? parseInt(queryParams.get('limit')!) : undefined
    const offset = queryParams.get('offset') ? parseInt(queryParams.get('offset')!) : undefined
    const includeStats = queryParams.get('includeStats') === 'true'

    console.log('Fetching Ayrshare post history...', { 
      platform, 
      limit, 
      offset, 
      includeStats 
    })

    // Build Ayrshare API URL with query parameters
    let ayrshareUrl = `${AYRSHARE_API_URL}/history`
    const ayrshareParams = new URLSearchParams()
    
    // Ayrshare API supports platform filtering directly
    if (platform) {
      ayrshareParams.append('platform', platform)
    }
    
    if (ayrshareParams.toString()) {
      ayrshareUrl += `?${ayrshareParams.toString()}`
    }

    const ayrshareResponse = await makeAyrshareRequest(ayrshareUrl, {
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
        errorData = { message: ayrshareResponse.statusText }
      }
      
      const errorMessage = errorData.message || 'Failed to fetch post history from Ayrshare API'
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
    
    // Ensure history array exists
    if (!Array.isArray(data.history)) {
      console.warn('No history array in response, creating empty array')
      data.history = []
    }

    let processedHistory = data.history

    // Apply client-side filtering if needed (for additional filters not supported by API)
    if (platform && !ayrshareParams.has('platform')) {
      processedHistory = filterHistoryByPlatform(processedHistory, platform)
    }

    // Apply pagination
    const paginatedResult = paginateHistory(processedHistory, limit, offset)
    
    // Build enhanced response
    const enhancedData = {
      history: paginatedResult.data,
      pagination: {
        total: paginatedResult.total,
        hasMore: paginatedResult.hasMore,
        limit: limit || null,
        offset: offset || 0
      },
      fetchedAt: new Date().toISOString(),
      filters: {
        platform: platform || null
      }
    }

    // Add statistics if requested
    if (includeStats) {
      enhancedData.analytics = enhanceHistoryData(processedHistory)
    }
    
    console.log(`Successfully fetched ${paginatedResult.data.length} posts from history (${paginatedResult.total} total)`)

    return new Response(JSON.stringify(enhancedData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
    
  } catch (error) {
    console.error('Unexpected error in ayrshare-history function:', error)
    
    let errorMessage = 'An unexpected error occurred while fetching post history'
    let statusCode = 500
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      errorMessage = 'Network error: Unable to connect to Ayrshare API'
      statusCode = 503
    } else if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return createErrorResponse(errorMessage, statusCode, {
      timestamp: new Date().toISOString(),
      function: 'ayrshare-history'
    })
  }
})
