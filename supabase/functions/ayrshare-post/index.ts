// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

interface PostData {
  post: string;
  platforms: string[];
  scheduleDate?: string;
  media_urls?: string[];
  shortenLinks?: boolean;
  twitterAutoThread?: boolean;
  instagramStory?: boolean;
  youTubeTitle?: string;
  youTubeDescription?: string;
  linkedInTitle?: string;
}

interface ErrorResponse {
  error: string;
  statusCode?: number;
  details?: any;
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const AYRSHARE_API_URL = 'https://app.ayrshare.com/api'
const MAX_RETRIES = 3
const RETRY_DELAY_MS = 1000

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Platform configurations
const PLATFORM_LIMITS = {
  twitter: { characterLimit: 280, mediaLimit: 4 },
  linkedin: { characterLimit: 3000, mediaLimit: 9 },
  facebook: { characterLimit: 63206, mediaLimit: 10 },
  instagram: { characterLimit: 2200, mediaLimit: 10 },
  youtube: { titleLimit: 100, descriptionLimit: 5000, videoRequired: true },
  tiktok: { characterLimit: 300, videoRequired: true },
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

function validatePostData(postData: PostData): ValidationResult {
  const errors: string[] = []

  // Basic validation
  if (!postData.post || !postData.post.trim()) {
    errors.push('Post content is required')
  }

  if (!postData.platforms || !Array.isArray(postData.platforms) || postData.platforms.length === 0) {
    errors.push('At least one platform must be selected')
  }

  // Schedule date validation
  if (postData.scheduleDate) {
    try {
      const scheduleTime = new Date(postData.scheduleDate)
      const now = new Date()
      
      if (isNaN(scheduleTime.getTime())) {
        errors.push('Invalid schedule date format')
      } else if (scheduleTime <= now) {
        errors.push('Schedule date must be in the future')
      }
    } catch {
      errors.push('Invalid schedule date format')
    }
  }

  // Platform-specific validation
  if (postData.platforms && Array.isArray(postData.platforms)) {
    for (const platform of postData.platforms) {
      const config = PLATFORM_LIMITS[platform as keyof typeof PLATFORM_LIMITS]
      if (!config) continue

      // Character limit validation
      if (config.characterLimit && postData.post && postData.post.length > config.characterLimit) {
        errors.push(`Post exceeds ${platform} character limit (${config.characterLimit})`)
      }

      // Media validation
      if (config.mediaLimit && postData.media_urls && postData.media_urls.length > config.mediaLimit) {
        errors.push(`Too many media files for ${platform} (max: ${config.mediaLimit})`)
      }

      // Platform-specific requirements
      if (platform === 'youtube') {
        if (!postData.youTubeTitle) {
          errors.push('YouTube title is required for YouTube posts')
        }
        if (config.videoRequired && (!postData.media_urls || postData.media_urls.length === 0)) {
          errors.push('YouTube posts require video content')
        }
        if (postData.youTubeTitle && postData.youTubeTitle.length > 100) {
          errors.push('YouTube title exceeds 100 character limit')
        }
        if (postData.youTubeDescription && postData.youTubeDescription.length > 5000) {
          errors.push('YouTube description exceeds 5000 character limit')
        }
      }

      if (platform === 'tiktok' && config.videoRequired) {
        if (!postData.media_urls || postData.media_urls.length === 0) {
          errors.push('TikTok posts require video content')
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

function optimizePostForPlatforms(postData: PostData): PostData {
  const optimized = { ...postData }

  if (postData.platforms && postData.post) {
    // Auto-threading for Twitter if content is too long
    if (postData.platforms.includes('twitter') && postData.post.length > 280) {
      optimized.twitterAutoThread = true
    }

    // Optimize hashtags for different platforms
    if (postData.platforms.includes('instagram')) {
      optimized.post = optimizeHashtagsForInstagram(postData.post)
    }

    if (postData.platforms.includes('linkedin')) {
      optimized.post = optimizeHashtagsForLinkedIn(postData.post)
    }
  }

  return optimized
}

function optimizeHashtagsForInstagram(content: string): string {
  const hashtagRegex = /#[\w]+/g
  const hashtags = content.match(hashtagRegex) || []
  
  if (hashtags.length > 30) {
    const limitedHashtags = hashtags.slice(0, 30)
    return content.replace(hashtagRegex, '').trim() + ' ' + limitedHashtags.join(' ')
  }
  
  return content
}

function optimizeHashtagsForLinkedIn(content: string): string {
  const hashtagRegex = /#[\w]+/g
  const hashtags = content.match(hashtagRegex) || []
  
  if (hashtags.length > 5) {
    const limitedHashtags = hashtags.slice(0, 5)
    return content.replace(hashtagRegex, '').trim() + ' ' + limitedHashtags.join(' ')
  }
  
  return content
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

  // Only allow POST requests
  if (req.method !== 'POST') {
    return createErrorResponse('Method not allowed. Use POST to create posts.', 405)
  }

  try {
    const AYRSHARE_API_KEY = Deno.env.get('AYRSHARE_API_KEY')
    if (!AYRSHARE_API_KEY) {
      return createErrorResponse(
        'Ayrshare API key not configured. Please set AYRSHARE_API_KEY environment variable.',
        401
      )
    }

    let postData: PostData
    try {
      postData = await req.json()
    } catch (error) {
      return createErrorResponse('Invalid JSON in request body', 400)
    }

    console.log('Validating post data...', { platforms: postData.platforms, contentLength: postData.post?.length })

    // Validate post data
    const validation = validatePostData(postData)
    if (!validation.valid) {
      return createErrorResponse(
        'Post validation failed',
        400,
        { validationErrors: validation.errors }
      )
    }

    // Optimize post for target platforms
    const optimizedPostData = optimizePostForPlatforms(postData)
    
    console.log('Creating post via Ayrshare API...', {
      platforms: optimizedPostData.platforms,
      scheduled: !!optimizedPostData.scheduleDate,
      hasMedia: !!optimizedPostData.media_urls?.length
    })

    const ayrshareResponse = await makeAyrshareRequest(`${AYRSHARE_API_URL}/post`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${AYRSHARE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(optimizedPostData),
    })

    if (!ayrshareResponse.ok) {
      let errorData: any = {}
      try {
        errorData = await ayrshareResponse.json()
      } catch {
        errorData = { message: ayrshareResponse.statusText }
      }
      
      const errorMessage = errorData.message || 'Failed to create post via Ayrshare API'
      console.error(`Ayrshare API error (${ayrshareResponse.status}):`, errorMessage, errorData)
      
      return createErrorResponse(
        errorMessage,
        ayrshareResponse.status,
        { 
          ayrshareError: errorData,
          originalPostData: postData
        }
      )
    }

    const responseData = await ayrshareResponse.json()
    
    // Add metadata to response
    const enhancedResponse = {
      ...responseData,
      createdAt: new Date().toISOString(),
      platformCount: optimizedPostData.platforms.length,
      optimizationsApplied: {
        twitterAutoThread: optimizedPostData.twitterAutoThread,
        hashtagOptimization: postData.post !== optimizedPostData.post
      }
    }
    
    console.log('Post created successfully:', {
      postId: responseData.id,
      platforms: optimizedPostData.platforms,
      status: responseData.status
    })

    return new Response(JSON.stringify(enhancedResponse), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
    
  } catch (error) {
    console.error('Unexpected error in ayrshare-post function:', error)
    
    let errorMessage = 'An unexpected error occurred while creating the post'
    let statusCode = 500
    
    if (error instanceof TypeError && error.message.includes('fetch')) {
      errorMessage = 'Network error: Unable to connect to Ayrshare API'
      statusCode = 503
    } else if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return createErrorResponse(errorMessage, statusCode, {
      timestamp: new Date().toISOString(),
      function: 'ayrshare-post'
    })
  }
})
