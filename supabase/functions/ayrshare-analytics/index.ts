// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

interface AyrshareAnalytics {
  postId: string;
  platform: string;
  clicks: number;
  likes?: number;
  comments?: number;
  shares?: number;
  impressions?: number;
  reach?: number;
  engagementRate?: number;
  date: string;
}

interface PlatformAnalytics {
  platform: string;
  totalPosts: number;
  totalClicks: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalImpressions: number;
  averageEngagement: number;
  topPerformingPost?: {
    id: string;
    content: string;
    metrics: AyrshareAnalytics;
  };
}

interface AnalyticsOverview {
  totalPosts: number;
  totalClicks: number;
  totalEngagements: number;
  averageEngagementRate: number;
  platformBreakdown: PlatformAnalytics[];
  timeRangeStats: {
    startDate: string;
    endDate: string;
    postsThisPeriod: number;
    engagementGrowth: number;
  };
  topPerformingPosts: Array<{
    id: string;
    content: string;
    platform: string;
    metrics: AyrshareAnalytics;
  }>;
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

function validateDateRange(startDate?: string, endDate?: string): { valid: boolean; error?: string } {
  if (startDate && endDate) {
    const start = new Date(startDate)
    const end = new Date(endDate)
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return { valid: false, error: 'Invalid date format. Use YYYY-MM-DD format.' }
    }
    
    if (start > end) {
      return { valid: false, error: 'Start date must be before end date.' }
    }
    
    // Check if date range is not too far in the past (optional business rule)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
    
    if (start < sixMonthsAgo) {
      console.warn('Requesting analytics for date range older than 6 months')
    }
  }
  
  return { valid: true }
}

async function fetchPostAnalytics(apiKey: string, postId: string): Promise<AyrshareAnalytics[]> {
  try {
    const response = await makeAyrshareRequest(`${AYRSHARE_API_URL}/analytics/post/${postId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      // If specific post analytics fail, return empty array rather than failing entire request
      console.warn(`Failed to fetch analytics for post ${postId}: ${response.status}`)
      return []
    }

    const data = await response.json()
    return Array.isArray(data.analytics) ? data.analytics : []
  } catch (error) {
    console.warn(`Error fetching analytics for post ${postId}:`, error)
    return []
  }
}

async function fetchPlatformAnalytics(
  apiKey: string, 
  platform: string, 
  startDate?: string, 
  endDate?: string
): Promise<any> {
  try {
    const params = new URLSearchParams({ platform })
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)

    const response = await makeAyrshareRequest(`${AYRSHARE_API_URL}/analytics?${params.toString()}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      console.warn(`Failed to fetch platform analytics for ${platform}: ${response.status}`)
      return null
    }

    return await response.json()
  } catch (error) {
    console.warn(`Error fetching platform analytics for ${platform}:`, error)
    return null
  }
}

function calculateEngagementRate(analytics: AyrshareAnalytics): number {
  const { likes = 0, comments = 0, shares = 0, impressions = 0 } = analytics
  const totalEngagements = likes + comments + shares
  
  if (impressions === 0) return 0
  return (totalEngagements / impressions) * 100
}

function aggregatePlatformData(postHistory: any[], analyticsData: AyrshareAnalytics[]): PlatformAnalytics[] {
  const platformMap = new Map<string, {
    posts: any[];
    analytics: AyrshareAnalytics[];
  }>()

  // Group posts by platform
  postHistory.forEach(post => {
    if (post.platforms && Array.isArray(post.platforms)) {
      post.platforms.forEach((platform: string) => {
        if (!platformMap.has(platform)) {
          platformMap.set(platform, { posts: [], analytics: [] })
        }
        platformMap.get(platform)!.posts.push(post)
      })
    }
  })

  // Group analytics by platform
  analyticsData.forEach(analytics => {
    if (!platformMap.has(analytics.platform)) {
      platformMap.set(analytics.platform, { posts: [], analytics: [] })
    }
    platformMap.get(analytics.platform)!.analytics.push(analytics)
  })

  // Calculate aggregated metrics for each platform
  const platformAnalytics: PlatformAnalytics[] = []

  platformMap.forEach((data, platform) => {
    const analytics = data.analytics
    const posts = data.posts

    const totalClicks = analytics.reduce((sum, a) => sum + (a.clicks || 0), 0)
    const totalLikes = analytics.reduce((sum, a) => sum + (a.likes || 0), 0)
    const totalComments = analytics.reduce((sum, a) => sum + (a.comments || 0), 0)
    const totalShares = analytics.reduce((sum, a) => sum + (a.shares || 0), 0)
    const totalImpressions = analytics.reduce((sum, a) => sum + (a.impressions || 0), 0)

    const engagementRates = analytics
      .map(calculateEngagementRate)
      .filter(rate => rate > 0)
    
    const averageEngagement = engagementRates.length > 0 
      ? engagementRates.reduce((sum, rate) => sum + rate, 0) / engagementRates.length 
      : 0

    // Find top performing post for this platform
    const topAnalytics = analytics.reduce((best, current) => {
      const currentEngagement = calculateEngagementRate(current)
      const bestEngagement = calculateEngagementRate(best)
      return currentEngagement > bestEngagement ? current : best
    }, analytics[0])

    const topPost = topAnalytics ? posts.find(p => p.id === topAnalytics.postId) : null

    platformAnalytics.push({
      platform,
      totalPosts: posts.length,
      totalClicks,
      totalLikes,
      totalComments,
      totalShares,
      totalImpressions,
      averageEngagement,
      topPerformingPost: topPost && topAnalytics ? {
        id: topPost.id,
        content: topPost.post.substring(0, 100) + (topPost.post.length > 100 ? '...' : ''),
        metrics: topAnalytics
      } : undefined
    })
  })

  return platformAnalytics.sort((a, b) => b.totalClicks - a.totalClicks)
}

function generateAnalyticsOverview(
  postHistory: any[],
  analyticsData: AyrshareAnalytics[],
  startDate?: string,
  endDate?: string
): AnalyticsOverview {
  const platformBreakdown = aggregatePlatformData(postHistory, analyticsData)
  
  const totalPosts = postHistory.length
  const totalClicks = analyticsData.reduce((sum, a) => sum + (a.clicks || 0), 0)
  const totalEngagements = analyticsData.reduce((sum, a) => 
    sum + (a.likes || 0) + (a.comments || 0) + (a.shares || 0), 0
  )
  
  const engagementRates = analyticsData
    .map(calculateEngagementRate)
    .filter(rate => rate > 0)
  
  const averageEngagementRate = engagementRates.length > 0
    ? engagementRates.reduce((sum, rate) => sum + rate, 0) / engagementRates.length
    : 0

  // Find top performing posts across all platforms
  const topPerformingPosts = analyticsData
    .map(analytics => {
      const post = postHistory.find(p => p.id === analytics.postId)
      return post ? {
        id: post.id,
        content: post.post.substring(0, 100) + (post.post.length > 100 ? '...' : ''),
        platform: analytics.platform,
        metrics: analytics
      } : null
    })
    .filter(Boolean)
    .sort((a, b) => calculateEngagementRate(b!.metrics) - calculateEngagementRate(a!.metrics))
    .slice(0, 10)

  // Calculate time range stats
  const now = new Date()
  const defaultStartDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
  
  const timeRangeStats = {
    startDate: startDate || defaultStartDate.toISOString().split('T')[0],
    endDate: endDate || now.toISOString().split('T')[0],
    postsThisPeriod: totalPosts,
    engagementGrowth: 0 // Would need historical data to calculate growth
  }

  return {
    totalPosts,
    totalClicks,
    totalEngagements,
    averageEngagementRate: Math.round(averageEngagementRate * 100) / 100,
    platformBreakdown,
    timeRangeStats,
    topPerformingPosts: topPerformingPosts as any[]
  }
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow GET requests
  if (req.method !== 'GET') {
    return createErrorResponse('Method not allowed. Use GET to fetch analytics.', 405)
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
    const postId = queryParams.get('postId')
    const platform = queryParams.get('platform')
    const startDate = queryParams.get('startDate')
    const endDate = queryParams.get('endDate')
    const overview = queryParams.get('overview') === 'true'

    // Validate date range if provided
    const dateValidation = validateDateRange(startDate || undefined, endDate || undefined)
    if (!dateValidation.valid) {
      return createErrorResponse(dateValidation.error!, 400)
    }

    console.log('Fetching Ayrshare analytics...', { 
      postId, 
      platform, 
      startDate, 
      endDate, 
      overview 
    })

    // Handle specific post analytics
    if (postId) {
      const analyticsData = await fetchPostAnalytics(AYRSHARE_API_KEY, postId)
      
      return new Response(JSON.stringify({
        postId,
        analytics: analyticsData,
        fetchedAt: new Date().toISOString()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // Handle platform-specific analytics
    if (platform && !overview) {
      const platformData = await fetchPlatformAnalytics(AYRSHARE_API_KEY, platform, startDate || undefined, endDate || undefined)
      
      if (!platformData) {
        return createErrorResponse(`Failed to fetch analytics for platform: ${platform}`)
      }

      return new Response(JSON.stringify({
        platform,
        analytics: platformData,
        dateRange: { startDate, endDate },
        fetchedAt: new Date().toISOString()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // Handle comprehensive analytics overview
    if (overview) {
      console.log('Generating comprehensive analytics overview...')
      
      // First, fetch post history
      const historyParams = new URLSearchParams()
      if (platform) historyParams.append('platform', platform)
      
      const historyUrl = `${AYRSHARE_API_URL}/history${historyParams.toString() ? `?${historyParams.toString()}` : ''}`
      const historyResponse = await makeAyrshareRequest(historyUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${AYRSHARE_API_KEY}`,
          'Content-Type': 'application/json',
        },
      })

      if (!historyResponse.ok) {
        return createErrorResponse('Failed to fetch post history for analytics overview')
      }

      const historyData = await historyResponse.json()
      const postHistory = historyData.history || []

      // Fetch analytics for each post
      const analyticsPromises = postHistory.map((post: any) => 
        fetchPostAnalytics(AYRSHARE_API_KEY, post.id)
      )
      
      const allAnalytics = await Promise.all(analyticsPromises)
      const flattenedAnalytics = allAnalytics.flat()

      // Generate comprehensive overview
      const analyticsOverview = generateAnalyticsOverview(
        postHistory,
        flattenedAnalytics,
        startDate || undefined,
        endDate || undefined
      )

      return new Response(JSON.stringify({
        overview: analyticsOverview,
        generatedAt: new Date().toISOString(),
        dataPoints: flattenedAnalytics.length,
        postsAnalyzed: postHistory.length
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // Default: return basic analytics info
    return createErrorResponse(
      'Please specify analytics type: postId for specific post, platform for platform analytics, or overview=true for comprehensive overview',
      400
    )
    
  } catch (error) {
    console.error('Unexpected error in ayrshare-analytics function:', error)
    
    let errorMessage = 'An unexpected error occurred while fetching analytics'
    let statusCode = 500
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      errorMessage = 'Network error: Unable to connect to Ayrshare API'
      statusCode = 503
    } else if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return createErrorResponse(errorMessage, statusCode, {
      timestamp: new Date().toISOString(),
      function: 'ayrshare-analytics'
    })
  }
})
