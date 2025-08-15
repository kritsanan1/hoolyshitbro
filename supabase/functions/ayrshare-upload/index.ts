// @ts-nocheck
/// <reference types="https://deno.land/x/deno/cli/types/deno.d.ts" />

import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

interface UploadResult {
  url: string;
  filename: string;
  size: number;
  type: string;
  platform?: string;
  optimized?: boolean;
}

interface ErrorResponse {
  error: string;
  statusCode?: number;
  details?: any;
}

const AYRSHARE_API_URL = 'https://app.ayrshare.com/api'
const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB
const MAX_RETRIES = 3
const RETRY_DELAY_MS = 1000

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Supported file types by platform
const PLATFORM_MEDIA_SUPPORT = {
  twitter: {
    images: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    videos: ['video/mp4', 'video/mov'],
    maxImageSize: 5 * 1024 * 1024, // 5MB
    maxVideoSize: 512 * 1024 * 1024, // 512MB
    maxVideoDuration: 140, // seconds
    maxImages: 4,
    maxVideos: 1
  },
  instagram: {
    images: ['image/jpeg', 'image/png'],
    videos: ['video/mp4', 'video/mov'],
    maxImageSize: 8 * 1024 * 1024, // 8MB
    maxVideoSize: 100 * 1024 * 1024, // 100MB
    maxVideoDuration: 60, // seconds
    maxImages: 10,
    maxVideos: 1,
    aspectRatio: { min: 0.8, max: 1.91 }
  },
  facebook: {
    images: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    videos: ['video/mp4', 'video/mov', 'video/avi'],
    maxImageSize: 4 * 1024 * 1024, // 4MB
    maxVideoSize: 1024 * 1024 * 1024, // 1GB
    maxVideoDuration: 240 * 60, // 4 hours
    maxImages: 10,
    maxVideos: 1
  },
  linkedin: {
    images: ['image/jpeg', 'image/png', 'image/gif'],
    videos: ['video/mp4', 'video/mov', 'video/wmv'],
    maxImageSize: 5 * 1024 * 1024, // 5MB
    maxVideoSize: 200 * 1024 * 1024, // 200MB
    maxVideoDuration: 10 * 60, // 10 minutes
    maxImages: 9,
    maxVideos: 1
  },
  youtube: {
    videos: ['video/mp4', 'video/mov', 'video/avi', 'video/wmv', 'video/flv'],
    maxVideoSize: 2 * 1024 * 1024 * 1024, // 2GB
    maxVideoDuration: 12 * 60 * 60, // 12 hours
    thumbnails: ['image/jpeg', 'image/png'],
    maxThumbnailSize: 2 * 1024 * 1024 // 2MB
  },
  tiktok: {
    videos: ['video/mp4', 'video/mov'],
    maxVideoSize: 500 * 1024 * 1024, // 500MB
    maxVideoDuration: 180, // 3 minutes
    minVideoDuration: 1, // 1 second
    aspectRatio: { preferred: 9/16 } // Vertical video preferred
  }
}

async function makeAyrshareRequest(
  url: string,
  options: RequestInit,
  retryAttempt = 0
): Promise<Response> {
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

function validateFileForPlatform(
  file: File,
  platform: string
): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  
  const config = PLATFORM_MEDIA_SUPPORT[platform as keyof typeof PLATFORM_MEDIA_SUPPORT]
  if (!config) {
    warnings.push(`Unknown platform: ${platform}. Using general validation.`)
    return { valid: true, errors, warnings }
  }

  const isImage = file.type.startsWith('image/')
  const isVideo = file.type.startsWith('video/')

  // Check file type support
  if (isImage && config.images) {
    if (!config.images.includes(file.type)) {
      errors.push(`${platform} does not support ${file.type}. Supported image types: ${config.images.join(', ')}`)
    }
  } else if (isVideo && config.videos) {
    if (!config.videos.includes(file.type)) {
      errors.push(`${platform} does not support ${file.type}. Supported video types: ${config.videos.join(', ')}`)
    }
  } else if (!isImage && !isVideo) {
    errors.push(`Unsupported file type: ${file.type}`)
  }

  // Check file size
  if (isImage && config.maxImageSize && file.size > config.maxImageSize) {
    errors.push(`Image file too large for ${platform}. Max size: ${Math.round(config.maxImageSize / 1024 / 1024)}MB`)
  }
  
  if (isVideo && config.maxVideoSize && file.size > config.maxVideoSize) {
    errors.push(`Video file too large for ${platform}. Max size: ${Math.round(config.maxVideoSize / 1024 / 1024)}MB`)
  }

  // Platform-specific warnings
  if (platform === 'instagram' && isImage) {
    warnings.push('Instagram images perform best with 1:1 aspect ratio (square format)')
  }
  
  if (platform === 'tiktok' && isVideo) {
    warnings.push('TikTok videos perform best in 9:16 vertical format')
  }
  
  if (platform === 'twitter' && isVideo) {
    warnings.push('Twitter videos should be under 2:20 for optimal engagement')
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  }
}

function generateOptimizationRecommendations(
  file: File,
  platforms: string[]
): { recommendations: string[]; canOptimize: boolean } {
  const recommendations: string[] = []
  let canOptimize = false

  const isImage = file.type.startsWith('image/')
  const isVideo = file.type.startsWith('video/')

  if (isImage) {
    // Check if image is too large for any platform
    const maxSizes = platforms.map(platform => {
      const config = PLATFORM_MEDIA_SUPPORT[platform as keyof typeof PLATFORM_MEDIA_SUPPORT]
      return config?.maxImageSize || MAX_FILE_SIZE
    })
    const minMaxSize = Math.min(...maxSizes)
    
    if (file.size > minMaxSize) {
      recommendations.push(`Compress image to ${Math.round(minMaxSize / 1024 / 1024)}MB or less`)
      canOptimize = true
    }

    // Format recommendations
    if (file.type === 'image/png' && platforms.some(p => p === 'instagram')) {
      recommendations.push('Convert PNG to JPEG for Instagram compatibility')
      canOptimize = true
    }

    // Quality recommendations
    if (file.size > 2 * 1024 * 1024) {
      recommendations.push('Optimize image quality for faster uploads')
      canOptimize = true
    }
  }

  if (isVideo) {
    // Check video size across platforms
    const maxSizes = platforms.map(platform => {
      const config = PLATFORM_MEDIA_SUPPORT[platform as keyof typeof PLATFORM_MEDIA_SUPPORT]
      return config?.maxVideoSize || MAX_FILE_SIZE
    })
    const minMaxSize = Math.min(...maxSizes)
    
    if (file.size > minMaxSize) {
      recommendations.push(`Compress video to ${Math.round(minMaxSize / 1024 / 1024)}MB or less`)
      canOptimize = true
    }

    // Format recommendations
    if (platforms.includes('tiktok') && !platforms.includes('youtube')) {
      recommendations.push('Optimize for vertical (9:16) aspect ratio for TikTok')
      canOptimize = true
    }

    if (platforms.includes('twitter') && file.size > 512 * 1024 * 1024) {
      recommendations.push('Compress video for Twitter (max 512MB)')
      canOptimize = true
    }
  }

  return { recommendations, canOptimize }
}

async function uploadToAyrshare(apiKey: string, file: File): Promise<UploadResult> {
  const formData = new FormData()
  formData.append('file', file)

  console.log(`Uploading file to Ayrshare: ${file.name} (${file.type}, ${Math.round(file.size / 1024)}KB)`)

  const response = await makeAyrshareRequest(`${AYRSHARE_API_URL}/upload`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      // Don't set Content-Type, let browser set it with boundary for FormData
    },
    body: formData,
  })

  if (!response.ok) {
    let errorData: any = {}
    try {
      errorData = await response.json()
    } catch {
      errorData = { message: response.statusText }
    }
    
    throw new Error(errorData.message || `Upload failed with status ${response.status}`)
  }

  const data = await response.json()
  
  return {
    url: data.url || data.link,
    filename: file.name,
    size: file.size,
    type: file.type,
    optimized: false
  }
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return createErrorResponse('Method not allowed. Use POST to upload media.', 405)
  }

  try {
    const AYRSHARE_API_KEY = Deno.env.get('AYRSHARE_API_KEY')
    if (!AYRSHARE_API_KEY) {
      return createErrorResponse(
        'Ayrshare API key not configured. Please set AYRSHARE_API_KEY environment variable.',
        401
      )
    }

    // Parse multipart form data
    const formData = await req.formData()
    const file = formData.get('file') as File
    const platforms = formData.get('platforms')?.toString().split(',') || []
    const validate = formData.get('validate') === 'true'
    const optimize = formData.get('optimize') === 'true'

    if (!file) {
      return createErrorResponse('No file provided. Please include a file in the request.', 400)
    }

    console.log('Processing media upload:', {
      filename: file.name,
      type: file.type,
      size: Math.round(file.size / 1024) + 'KB',
      platforms: platforms.length > 0 ? platforms : ['general'],
      validate,
      optimize
    })

    // Basic file validation
    if (file.size > MAX_FILE_SIZE) {
      return createErrorResponse(
        `File too large. Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB`,
        400
      )
    }

    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
      return createErrorResponse(
        'Unsupported file type. Please upload images or videos only.',
        400
      )
    }

    const result: any = {
      filename: file.name,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString()
    }

    // Platform validation if requested
    if (validate && platforms.length > 0) {
      const validationResults = platforms.map(platform => ({
        platform,
        ...validateFileForPlatform(file, platform.trim())
      }))

      const allErrors = validationResults.flatMap(r => r.errors)
      const allWarnings = validationResults.flatMap(r => r.warnings)

      result.validation = {
        platforms: validationResults,
        hasErrors: allErrors.length > 0,
        hasWarnings: allWarnings.length > 0,
        summary: {
          errors: allErrors,
          warnings: allWarnings
        }
      }

      // Stop if there are validation errors
      if (allErrors.length > 0) {
        return createErrorResponse(
          'File validation failed for target platforms',
          400,
          result.validation
        )
      }
    }

    // Optimization recommendations
    if (platforms.length > 0) {
      const optimization = generateOptimizationRecommendations(file, platforms)
      result.optimization = optimization

      if (optimize && optimization.canOptimize) {
        result.optimization.note = 'File optimization not implemented in this version. Uploading original file.'
      }
    }

    // Upload to Ayrshare
    try {
      const uploadResult = await uploadToAyrshare(AYRSHARE_API_KEY, file)
      result.upload = uploadResult
      result.success = true

      console.log('Media upload successful:', {
        filename: uploadResult.filename,
        url: uploadResult.url,
        size: uploadResult.size
      })

    } catch (uploadError) {
      console.error('Upload to Ayrshare failed:', uploadError)
      
      return createErrorResponse(
        `Upload failed: ${uploadError instanceof Error ? uploadError.message : 'Unknown error'}`,
        500,
        {
          ...result,
          uploadError: uploadError instanceof Error ? uploadError.message : 'Unknown error'
        }
      )
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
    
  } catch (error) {
    console.error('Unexpected error in media upload:', error)
    
    let errorMessage = 'An unexpected error occurred during media upload'
    let statusCode = 500
    
    if (error instanceof Error) {
      errorMessage = error.message
    }
    
    return createErrorResponse(errorMessage, statusCode, {
      timestamp: new Date().toISOString(),
      function: 'ayrshare-upload'
    })
  }
})
