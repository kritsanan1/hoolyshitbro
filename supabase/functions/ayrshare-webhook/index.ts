// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface WebhookEvent {
  event: string;
  data: {
    id: string;
    post: string;
    platforms: string[];
    status: 'success' | 'error' | 'pending' | 'scheduled';
    publishedDate?: string;
    scheduleDate?: string;
    errors?: string[];
    analytics?: {
      clicks?: number;
      likes?: number;
      comments?: number;
      shares?: number;
    };
  };
  timestamp: string;
}

interface ErrorResponse {
  error: string;
  statusCode?: number;
  details?: any;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-signature',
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

function createSuccessResponse(message: string, data?: any): Response {
  return new Response(JSON.stringify({
    success: true,
    message,
    data,
    processedAt: new Date().toISOString()
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status: 200,
  })
}

async function verifyWebhookSignature(
  payload: string,
  signature: string | null,
  secret: string
): Promise<boolean> {
  if (!signature || !secret) {
    console.warn('No signature or secret provided for webhook verification')
    return false
  }

  try {
    // Remove 'sha256=' prefix if present
    const cleanSignature = signature.replace(/^sha256=/, '')
    
    // Create expected signature
    const encoder = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    
    const signatureArrayBuffer = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(payload)
    )
    
    const expectedSignature = Array.from(new Uint8Array(signatureArrayBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
    
    // Constant-time comparison to prevent timing attacks
    if (expectedSignature.length !== cleanSignature.length) {
      return false
    }
    
    let result = 0
    for (let i = 0; i < expectedSignature.length; i++) {
      result |= expectedSignature.charCodeAt(i) ^ cleanSignature.charCodeAt(i)
    }
    
    return result === 0
  } catch (error) {
    console.error('Error verifying webhook signature:', error)
    return false
  }
}

async function handlePostPublished(eventData: WebhookEvent['data']): Promise<void> {
  console.log('Handling post published event:', {
    postId: eventData.id,
    platforms: eventData.platforms,
    status: eventData.status
  })

  // Here you can implement custom logic for when a post is published
  // For example:
  // - Update local database
  // - Send notifications to users
  // - Trigger analytics collection
  // - Update dashboard in real-time

  // Example: Log successful publication
  if (eventData.status === 'success') {
    console.log(`Post ${eventData.id} successfully published to platforms:`, eventData.platforms)
  }
}

async function handlePostFailed(eventData: WebhookEvent['data']): Promise<void> {
  console.log('Handling post failed event:', {
    postId: eventData.id,
    platforms: eventData.platforms,
    errors: eventData.errors
  })

  // Here you can implement custom logic for when a post fails
  // For example:
  // - Log error details
  // - Send error notifications to admins
  // - Attempt to retry the post
  // - Update user interface with error status

  console.error(`Post ${eventData.id} failed to publish:`, eventData.errors)
}

async function handlePostScheduled(eventData: WebhookEvent['data']): Promise<void> {
  console.log('Handling post scheduled event:', {
    postId: eventData.id,
    platforms: eventData.platforms,
    scheduleDate: eventData.scheduleDate
  })

  // Here you can implement custom logic for when a post is scheduled
  // For example:
  // - Update local scheduling database
  // - Send confirmation to user
  // - Set up reminder notifications
}

async function handleAnalyticsUpdate(eventData: WebhookEvent['data']): Promise<void> {
  console.log('Handling analytics update event:', {
    postId: eventData.id,
    analytics: eventData.analytics
  })

  // Here you can implement custom logic for analytics updates
  // For example:
  // - Store analytics data in local database
  // - Update dashboard metrics
  // - Trigger reporting workflows
  // - Send performance notifications
}

async function processWebhookEvent(webhookEvent: WebhookEvent): Promise<void> {
  const { event, data } = webhookEvent

  console.log(`Processing webhook event: ${event}`, {
    postId: data.id,
    timestamp: webhookEvent.timestamp
  })

  try {
    switch (event) {
      case 'post.published':
      case 'post.success':
        await handlePostPublished(data)
        break

      case 'post.failed':
      case 'post.error':
        await handlePostFailed(data)
        break

      case 'post.scheduled':
        await handlePostScheduled(data)
        break

      case 'analytics.updated':
      case 'post.analytics':
        await handleAnalyticsUpdate(data)
        break

      default:
        console.warn(`Unknown webhook event type: ${event}`)
        // Don't throw an error for unknown events, just log them
        break
    }

    console.log(`Successfully processed webhook event: ${event}`)
  } catch (error) {
    console.error(`Error processing webhook event ${event}:`, error)
    throw error
  }
}

async function validateWebhookPayload(payload: any): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = []

  if (!payload || typeof payload !== 'object') {
    errors.push('Invalid payload: must be a JSON object')
    return { valid: false, errors }
  }

  if (!payload.event || typeof payload.event !== 'string') {
    errors.push('Missing or invalid event type')
  }

  if (!payload.data || typeof payload.data !== 'object') {
    errors.push('Missing or invalid event data')
  } else {
    // Validate event data structure
    if (!payload.data.id) {
      errors.push('Missing post ID in event data')
    }

    if (!payload.data.status) {
      errors.push('Missing status in event data')
    }

    if (!Array.isArray(payload.data.platforms)) {
      errors.push('Invalid or missing platforms array in event data')
    }
  }

  if (!payload.timestamp) {
    errors.push('Missing timestamp in webhook payload')
  } else {
    // Validate timestamp is not too old (prevent replay attacks)
    const eventTime = new Date(payload.timestamp)
    const now = new Date()
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000)

    if (eventTime < fiveMinutesAgo) {
      errors.push('Webhook event is too old (older than 5 minutes)')
    }

    if (eventTime > now) {
      errors.push('Webhook event timestamp is in the future')
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow POST requests for webhooks
  if (req.method !== 'POST') {
    return createErrorResponse('Method not allowed. Webhooks must use POST.', 405)
  }

  try {
    // Get webhook secret from environment
    const WEBHOOK_SECRET = Deno.env.get('AYRSHARE_WEBHOOK_SECRET')
    if (!WEBHOOK_SECRET) {
      console.warn('AYRSHARE_WEBHOOK_SECRET not configured. Webhook signature verification disabled.')
    }

    // Get the raw request body for signature verification
    const rawBody = await req.text()
    
    // Verify webhook signature if secret is configured
    if (WEBHOOK_SECRET) {
      const signature = req.headers.get('x-webhook-signature') || req.headers.get('x-signature')
      
      const isValidSignature = await verifyWebhookSignature(rawBody, signature, WEBHOOK_SECRET)
      if (!isValidSignature) {
        console.error('Invalid webhook signature')
        return createErrorResponse('Invalid webhook signature', 401)
      }
      
      console.log('Webhook signature verified successfully')
    }

    // Parse the JSON payload
    let payload: WebhookEvent
    try {
      payload = JSON.parse(rawBody)
    } catch (error) {
      return createErrorResponse('Invalid JSON payload', 400, { parseError: error.message })
    }

    // Validate webhook payload structure
    const validation = await validateWebhookPayload(payload)
    if (!validation.valid) {
      return createErrorResponse(
        'Invalid webhook payload',
        400,
        { validationErrors: validation.errors }
      )
    }

    console.log('Webhook payload validated successfully:', {
      event: payload.event,
      postId: payload.data.id,
      timestamp: payload.timestamp
    })

    // Process the webhook event
    await processWebhookEvent(payload)

    // Return success response
    return createSuccessResponse(
      `Webhook event '${payload.event}' processed successfully`,
      {
        eventType: payload.event,
        postId: payload.data.id,
        processedAt: new Date().toISOString()
      }
    )

  } catch (error) {
    console.error('Unexpected error in webhook handler:', error)
    
    let errorMessage = 'An unexpected error occurred while processing webhook'
    let statusCode = 500
    
    if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return createErrorResponse(errorMessage, statusCode, {
      timestamp: new Date().toISOString(),
      function: 'ayrshare-webhook'
    })
  }
})
