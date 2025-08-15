// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

interface BulkPostData {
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
  tags?: string[];
  priority?: 'low' | 'medium' | 'high';
}

interface BulkOperation {
  posts: BulkPostData[];
  batchSettings?: {
    delayBetweenPosts?: number; // Milliseconds
    maxConcurrentRequests?: number;
    stopOnFirstError?: boolean;
    validateAll?: boolean;
  };
  scheduling?: {
    startDate?: string;
    endDate?: string;
    frequency?: 'hourly' | 'daily' | 'weekly';
    timeSlots?: string[]; // Array of time slots like ["09:00", "12:00", "18:00"]
    skipWeekends?: boolean;
  };
}

interface BulkResult {
  totalPosts: number;
  successful: number;
  failed: number;
  results: Array<{
    index: number;
    success: boolean;
    postId?: string;
    data?: any;
    error?: string;
    retryCount?: number;
  }>;
  executionTime: number;
  batchId: string;
}

interface ErrorResponse {
  error: string;
  statusCode?: number;
  details?: any;
}

const AYRSHARE_API_URL = 'https://app.ayrshare.com/api'
const MAX_RETRIES = 3
const RETRY_DELAY_MS = 1000
const MAX_BATCH_SIZE = 50 // Limit bulk operations to prevent overwhelming the API

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Rate limiting for bulk operations
class BulkRateLimiter {
  private requests: number[] = []
  private limit: number
  private maxConcurrent: number
  private activeRequests = 0

  constructor(requestsPerMinute = 30, maxConcurrent = 5) {
    this.limit = requestsPerMinute
    this.maxConcurrent = maxConcurrent
  }

  async throttle(): Promise<void> {
    // Wait if we've hit the concurrent request limit
    while (this.activeRequests >= this.maxConcurrent) {
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    const now = Date.now()
    this.requests = this.requests.filter(time => now - time < 60000)
    
    if (this.requests.length >= this.limit) {
      const waitTime = 60000 - (now - this.requests[0])
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
    
    this.requests.push(now)
    this.activeRequests++
  }

  release(): void {
    this.activeRequests = Math.max(0, this.activeRequests - 1)
  }
}

const bulkRateLimiter = new BulkRateLimiter()

async function makeAyrshareRequest(
  url: string,
  options: RequestInit,
  retryAttempt = 0
): Promise<Response> {
  await bulkRateLimiter.throttle()
  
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
  } finally {
    bulkRateLimiter.release()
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

function validateBulkOperation(operation: BulkOperation): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!operation.posts || !Array.isArray(operation.posts)) {
    errors.push('Posts array is required')
    return { valid: false, errors }
  }

  if (operation.posts.length === 0) {
    errors.push('At least one post is required')
  }

  if (operation.posts.length > MAX_BATCH_SIZE) {
    errors.push(`Batch size exceeds maximum limit of ${MAX_BATCH_SIZE} posts`)
  }

  // Validate each post
  operation.posts.forEach((post, index) => {
    if (!post.post || !post.post.trim()) {
      errors.push(`Post ${index + 1}: Content is required`)
    }

    if (!post.platforms || !Array.isArray(post.platforms) || post.platforms.length === 0) {
      errors.push(`Post ${index + 1}: At least one platform must be selected`)
    }

    if (post.scheduleDate) {
      try {
        const scheduleTime = new Date(post.scheduleDate)
        const now = new Date()
        
        if (isNaN(scheduleTime.getTime())) {
          errors.push(`Post ${index + 1}: Invalid schedule date format`)
        } else if (scheduleTime <= now) {
          errors.push(`Post ${index + 1}: Schedule date must be in the future`)
        }
      } catch {
        errors.push(`Post ${index + 1}: Invalid schedule date format`)
      }
    }
  })

  // Validate scheduling settings
  if (operation.scheduling) {
    const { startDate, endDate, frequency, timeSlots } = operation.scheduling

    if (startDate && endDate) {
      const start = new Date(startDate)
      const end = new Date(endDate)
      
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        errors.push('Invalid start or end date in scheduling settings')
      } else if (start >= end) {
        errors.push('Start date must be before end date in scheduling settings')
      }
    }

    if (frequency && !['hourly', 'daily', 'weekly'].includes(frequency)) {
      errors.push('Invalid frequency. Must be hourly, daily, or weekly')
    }

    if (timeSlots && timeSlots.length > 0) {
      timeSlots.forEach((slot, index) => {
        if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(slot)) {
          errors.push(`Invalid time slot format at index ${index}. Use HH:MM format`)
        }
      })
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

function generateSchedule(posts: BulkPostData[], scheduling: BulkOperation['scheduling']): BulkPostData[] {
  if (!scheduling || !scheduling.startDate) {
    return posts // Return posts as-is if no scheduling
  }

  const { startDate, endDate, frequency = 'daily', timeSlots = ['09:00'], skipWeekends = false } = scheduling
  
  const start = new Date(startDate)
  const end = endDate ? new Date(endDate) : new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000) // 30 days default
  
  const scheduledPosts: BulkPostData[] = []
  let currentDate = new Date(start)
  let postIndex = 0
  let timeSlotIndex = 0

  while (currentDate <= end && postIndex < posts.length) {
    // Skip weekends if requested
    if (skipWeekends && (currentDate.getDay() === 0 || currentDate.getDay() === 6)) {
      currentDate.setDate(currentDate.getDate() + 1)
      continue
    }

    const timeSlot = timeSlots[timeSlotIndex]
    const [hours, minutes] = timeSlot.split(':').map(Number)
    
    const scheduleDateTime = new Date(currentDate)
    scheduleDateTime.setHours(hours, minutes, 0, 0)

    // Only schedule if the time is in the future
    if (scheduleDateTime > new Date()) {
      const post = { ...posts[postIndex] }
      post.scheduleDate = scheduleDateTime.toISOString()
      scheduledPosts.push(post)
      postIndex++
    }

    // Move to next time slot
    timeSlotIndex++
    if (timeSlotIndex >= timeSlots.length) {
      timeSlotIndex = 0
      
      // Move to next date based on frequency
      switch (frequency) {
        case 'hourly':
          currentDate.setHours(currentDate.getHours() + 1)
          break
        case 'daily':
          currentDate.setDate(currentDate.getDate() + 1)
          break
        case 'weekly':
          currentDate.setDate(currentDate.getDate() + 7)
          break
      }
    }
  }

  return scheduledPosts
}

async function createSinglePost(
  apiKey: string,
  postData: BulkPostData,
  index: number
): Promise<{ index: number; success: boolean; postId?: string; data?: any; error?: string; retryCount?: number }> {
  let retryCount = 0
  
  while (retryCount <= MAX_RETRIES) {
    try {
      const response = await makeAyrshareRequest(`${AYRSHARE_API_URL}/post`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(postData),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }))
        
        // Don't retry client errors (4xx)
        if (response.status >= 400 && response.status < 500) {
          return {
            index,
            success: false,
            error: errorData.message || `HTTP ${response.status}`,
            retryCount
          }
        }
        
        throw new Error(errorData.message || `HTTP ${response.status}`)
      }

      const data = await response.json()
      
      return {
        index,
        success: true,
        postId: data.id,
        data,
        retryCount
      }
      
    } catch (error) {
      retryCount++
      
      if (retryCount > MAX_RETRIES) {
        return {
          index,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          retryCount: retryCount - 1
        }
      }
      
      // Wait before retry
      const delay = Math.pow(2, retryCount - 1) * RETRY_DELAY_MS
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  return {
    index,
    success: false,
    error: 'Max retries exceeded',
    retryCount: MAX_RETRIES
  }
}

async function executeBulkOperation(
  apiKey: string,
  operation: BulkOperation
): Promise<BulkResult> {
  const startTime = Date.now()
  const batchId = crypto.randomUUID()
  
  console.log(`Starting bulk operation ${batchId} with ${operation.posts.length} posts`)

  // Apply scheduling if specified
  const postsToCreate = operation.scheduling 
    ? generateSchedule(operation.posts, operation.scheduling)
    : operation.posts

  console.log(`Generated ${postsToCreate.length} scheduled posts`)

  const batchSettings = {
    delayBetweenPosts: 1000,
    maxConcurrentRequests: 5,
    stopOnFirstError: false,
    validateAll: true,
    ...operation.batchSettings
  }

  const results: BulkResult['results'] = []
  let successful = 0
  let failed = 0

  // Sort posts by priority if specified
  const sortedPosts = postsToCreate
    .map((post, index) => ({ post, originalIndex: index }))
    .sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 }
      const aPriority = priorityOrder[a.post.priority || 'medium']
      const bPriority = priorityOrder[b.post.priority || 'medium']
      return bPriority - aPriority
    })

  // Process posts with concurrency control
  const semaphore = Array(batchSettings.maxConcurrentRequests).fill(null)
  let processedCount = 0

  const processPost = async (postData: BulkPostData, index: number): Promise<void> => {
    const result = await createSinglePost(apiKey, postData, index)
    results.push(result)
    
    if (result.success) {
      successful++
      console.log(`Post ${index + 1}/${postsToCreate.length} created successfully (ID: ${result.postId})`)
    } else {
      failed++
      console.error(`Post ${index + 1}/${postsToCreate.length} failed: ${result.error}`)
      
      if (batchSettings.stopOnFirstError) {
        throw new Error(`Stopping bulk operation due to error: ${result.error}`)
      }
    }
    
    processedCount++
    
    // Add delay between posts if specified
    if (batchSettings.delayBetweenPosts > 0 && processedCount < postsToCreate.length) {
      await new Promise(resolve => setTimeout(resolve, batchSettings.delayBetweenPosts))
    }
  }

  // Execute posts in batches
  const batches: Promise<void>[] = []
  
  for (let i = 0; i < sortedPosts.length; i += batchSettings.maxConcurrentRequests) {
    const batch = sortedPosts
      .slice(i, i + batchSettings.maxConcurrentRequests)
      .map(({ post, originalIndex }) => processPost(post, originalIndex))
    
    batches.push(Promise.all(batch).then(() => {}))
  }

  try {
    await Promise.all(batches)
  } catch (error) {
    console.error('Bulk operation stopped due to error:', error)
  }

  const executionTime = Date.now() - startTime
  
  console.log(`Bulk operation ${batchId} completed: ${successful} successful, ${failed} failed in ${executionTime}ms`)

  return {
    totalPosts: postsToCreate.length,
    successful,
    failed,
    results: results.sort((a, b) => a.index - b.index),
    executionTime,
    batchId
  }
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return createErrorResponse('Method not allowed. Use POST for bulk operations.', 405)
  }

  try {
    const AYRSHARE_API_KEY = Deno.env.get('AYRSHARE_API_KEY')
    if (!AYRSHARE_API_KEY) {
      return createErrorResponse(
        'Ayrshare API key not configured. Please set AYRSHARE_API_KEY environment variable.',
        401
      )
    }

    let operation: BulkOperation
    try {
      operation = await req.json()
    } catch (error) {
      return createErrorResponse('Invalid JSON in request body', 400)
    }

    console.log('Validating bulk operation...', { 
      postCount: operation.posts?.length,
      hasScheduling: !!operation.scheduling 
    })

    // Validate bulk operation
    const validation = validateBulkOperation(operation)
    if (!validation.valid) {
      return createErrorResponse(
        'Bulk operation validation failed',
        400,
        { validationErrors: validation.errors }
      )
    }

    console.log('Executing bulk operation...', {
      totalPosts: operation.posts.length,
      hasScheduling: !!operation.scheduling,
      batchSettings: operation.batchSettings
    })

    // Execute bulk operation
    const result = await executeBulkOperation(AYRSHARE_API_KEY, operation)

    console.log('Bulk operation completed:', {
      batchId: result.batchId,
      successful: result.successful,
      failed: result.failed,
      executionTime: result.executionTime
    })

    return new Response(JSON.stringify({
      ...result,
      completedAt: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
    
  } catch (error) {
    console.error('Unexpected error in bulk operation:', error)
    
    let errorMessage = 'An unexpected error occurred during bulk operation'
    let statusCode = 500
    
    if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return createErrorResponse(errorMessage, statusCode, {
      timestamp: new Date().toISOString(),
      function: 'ayrshare-bulk'
    })
  }
})
