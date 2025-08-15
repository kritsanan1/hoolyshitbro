/**
 * Enhanced Ayrshare API Client
 * Implements comprehensive error handling, rate limiting, and platform optimization
 * Based on Ayrshare API Implementation Guide
 */

export interface AyrshareConfig {
  apiKey: string;
  baseUrl?: string;
  rateLimit?: {
    requestsPerMinute: number;
    retryAttempts: number;
    retryDelayMs: number;
  };
}

export interface PostData {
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

export interface AyrshareProfile {
  profileKey: string;
  socialNetwork: string;
  title: string;
  username?: string;
  followers?: number;
  isActive: boolean;
}

export interface AyrsharePost {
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

export interface AyrshareAnalytics {
  postId: string;
  platform: string;
  clicks: number;
  likes?: number;
  comments?: number;
  shares?: number;
  impressions?: number;
  reach?: number;
}

export class AyrshareAPIError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public response?: any
  ) {
    super(message);
    this.name = 'AyrshareAPIError';
  }
}

export class RateLimiter {
  private requests: number[] = [];
  private limit: number;

  constructor(requestsPerMinute = 60) {
    this.limit = requestsPerMinute;
  }

  async throttle(): Promise<void> {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < 60000);
    
    if (this.requests.length >= this.limit) {
      const waitTime = 60000 - (now - this.requests[0]);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.requests.push(now);
  }
}

export class AyrshareClient {
  private config: Required<AyrshareConfig>;
  private rateLimiter: RateLimiter;

  constructor(config: AyrshareConfig) {
    this.config = {
      apiKey: config.apiKey,
      baseUrl: config.baseUrl || 'https://app.ayrshare.com/api',
      rateLimit: {
        requestsPerMinute: 60,
        retryAttempts: 3,
        retryDelayMs: 1000,
        ...config.rateLimit
      }
    };
    this.rateLimiter = new RateLimiter(this.config.rateLimit.requestsPerMinute);
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const maxRetries = this.config.rateLimit.retryAttempts;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        await this.rateLimiter.throttle();

        const response = await fetch(`${this.config.baseUrl}${endpoint}`, {
          ...options,
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json',
            ...options.headers,
          },
        });

        if (response.status === 429) {
          // Rate limited - exponential backoff
          const delay = Math.pow(2, attempt) * this.config.rateLimit.retryDelayMs;
          await new Promise(resolve => setTimeout(resolve, delay));
          attempt++;
          continue;
        }

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new AyrshareAPIError(
            errorData.message || `HTTP ${response.status}: ${response.statusText}`,
            response.status,
            errorData
          );
        }

        return await response.json();
      } catch (error) {
        if (error instanceof AyrshareAPIError) {
          // Don't retry API errors unless they're temporary
          if (error.statusCode >= 500 || error.statusCode === 429) {
            if (attempt === maxRetries - 1) throw error;
            attempt++;
            continue;
          }
          throw error;
        }

        // Network or other errors - retry
        if (attempt === maxRetries - 1) throw error;
        attempt++;
        
        // Exponential backoff for network errors
        const delay = Math.pow(2, attempt) * this.config.rateLimit.retryDelayMs;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw new Error('Max retries exceeded');
  }

  /**
   * Get all connected social media profiles
   */
  async getProfiles(): Promise<{ profiles: AyrshareProfile[] }> {
    return this.makeRequest<{ profiles: AyrshareProfile[] }>('/profiles');
  }

  /**
   * Create a new post
   */
  async createPost(postData: PostData): Promise<any> {
    // Platform-specific optimizations
    const optimizedData = this.optimizePostForPlatforms(postData);
    
    return this.makeRequest('/post', {
      method: 'POST',
      body: JSON.stringify(optimizedData),
    });
  }

  /**
   * Get post history with optional filtering
   */
  async getHistory(options?: {
    platform?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ history: AyrsharePost[] }> {
    const params = new URLSearchParams();
    if (options?.platform) params.append('platform', options.platform);
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.offset) params.append('offset', options.offset.toString());

    const queryString = params.toString();
    const endpoint = queryString ? `/history?${queryString}` : '/history';
    
    return this.makeRequest<{ history: AyrsharePost[] }>(endpoint);
  }

  /**
   * Get analytics for a specific post
   */
  async getPostAnalytics(postId: string): Promise<{ analytics: AyrshareAnalytics[] }> {
    return this.makeRequest<{ analytics: AyrshareAnalytics[] }>(`/analytics/post/${postId}`);
  }

  /**
   * Get analytics for a platform
   */
  async getPlatformAnalytics(
    platform: string,
    options?: { startDate?: string; endDate?: string }
  ): Promise<{ analytics: any }> {
    const params = new URLSearchParams({ platform });
    if (options?.startDate) params.append('startDate', options.startDate);
    if (options?.endDate) params.append('endDate', options.endDate);

    return this.makeRequest<{ analytics: any }>(`/analytics?${params.toString()}`);
  }

  /**
   * Delete a scheduled post
   */
  async deletePost(postId: string): Promise<{ success: boolean }> {
    return this.makeRequest<{ success: boolean }>(`/delete/${postId}`, {
      method: 'DELETE',
    });
  }

  /**
   * Update a scheduled post
   */
  async updatePost(postId: string, postData: Partial<PostData>): Promise<any> {
    const optimizedData = this.optimizePostForPlatforms(postData);
    
    return this.makeRequest(`/update/${postId}`, {
      method: 'PUT',
      body: JSON.stringify(optimizedData),
    });
  }

  /**
   * Create multiple posts in bulk
   */
  async createBulkPosts(posts: PostData[]): Promise<any[]> {
    const results = [];
    
    for (const post of posts) {
      try {
        const result = await this.createPost(post);
        results.push({ success: true, data: result });
        
        // Small delay between bulk requests to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        results.push({ 
          success: false, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    }
    
    return results;
  }

  /**
   * Upload media file
   */
  async uploadMedia(file: File): Promise<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);

    return this.makeRequest<{ url: string }>('/upload', {
      method: 'POST',
      body: formData,
      headers: {
        // Remove Content-Type to let browser set it with boundary
      },
    });
  }

  /**
   * Optimize post content for specific platforms
   */
  private optimizePostForPlatforms(postData: Partial<PostData>): Partial<PostData> {
    const optimized = { ...postData };

    if (postData.platforms && postData.post) {
      // Character limit optimizations
      const platformLimits = {
        twitter: 280,
        linkedin: 3000,
        facebook: 63206,
        instagram: 2200,
      };

      // Check if post exceeds any platform limits
      for (const platform of postData.platforms) {
        const limit = platformLimits[platform as keyof typeof platformLimits];
        if (limit && postData.post.length > limit) {
          console.warn(`Post exceeds ${platform} character limit (${limit})`);
        }
      }

      // Auto-threading for Twitter if content is too long
      if (postData.platforms.includes('twitter') && postData.post.length > 280) {
        optimized.twitterAutoThread = true;
      }

      // Optimize hashtags for different platforms
      if (postData.platforms.includes('instagram')) {
        // Instagram allows up to 30 hashtags
        optimized.post = this.optimizeHashtagsForInstagram(postData.post);
      }

      if (postData.platforms.includes('linkedin')) {
        // LinkedIn performs better with fewer hashtags (3-5)
        optimized.post = this.optimizeHashtagsForLinkedIn(postData.post);
      }
    }

    return optimized;
  }

  private optimizeHashtagsForInstagram(content: string): string {
    // Extract hashtags and limit to 30 for Instagram
    const hashtagRegex = /#[\w]+/g;
    const hashtags = content.match(hashtagRegex) || [];
    
    if (hashtags.length > 30) {
      const limitedHashtags = hashtags.slice(0, 30);
      return content.replace(hashtagRegex, '').trim() + ' ' + limitedHashtags.join(' ');
    }
    
    return content;
  }

  private optimizeHashtagsForLinkedIn(content: string): string {
    // Extract hashtags and limit to 5 for optimal LinkedIn performance
    const hashtagRegex = /#[\w]+/g;
    const hashtags = content.match(hashtagRegex) || [];
    
    if (hashtags.length > 5) {
      const limitedHashtags = hashtags.slice(0, 5);
      return content.replace(hashtagRegex, '').trim() + ' ' + limitedHashtags.join(' ');
    }
    
    return content;
  }

  /**
   * Validate post data before sending
   */
  validatePostData(postData: PostData): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!postData.post || !postData.post.trim()) {
      errors.push('Post content is required');
    }

    if (!postData.platforms || postData.platforms.length === 0) {
      errors.push('At least one platform must be selected');
    }

    if (postData.scheduleDate) {
      const scheduleTime = new Date(postData.scheduleDate);
      const now = new Date();
      
      if (scheduleTime <= now) {
        errors.push('Schedule date must be in the future');
      }
    }

    // Platform-specific validations
    if (postData.platforms?.includes('youtube')) {
      if (!postData.youTubeTitle) {
        errors.push('YouTube title is required for YouTube posts');
      }
      if (!postData.media_urls || postData.media_urls.length === 0) {
        errors.push('YouTube posts require video content');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

// Platform-specific configurations
export const PLATFORM_CONFIGS = {
  twitter: {
    characterLimit: 280,
    mediaLimit: 4,
    videoLimit: '2:20',
    hashtagLimit: 2,
  },
  linkedin: {
    characterLimit: 3000,
    mediaLimit: 9,
    videoLimit: '10:00',
    hashtagLimit: 5,
  },
  facebook: {
    characterLimit: 63206,
    mediaLimit: 10,
    videoLimit: '4:00:00',
    hashtagLimit: 10,
  },
  instagram: {
    characterLimit: 2200,
    mediaLimit: 10,
    videoLimit: '1:00',
    hashtagLimit: 30,
  },
  youtube: {
    titleLimit: 100,
    descriptionLimit: 5000,
    videoRequired: true,
  },
  tiktok: {
    characterLimit: 300,
    videoRequired: true,
    videoLimit: '3:00',
  },
};

// Helper functions for common operations
export const AyrshareUtils = {
  /**
   * Format date for Ayrshare API
   */
  formatScheduleDate(date: Date): string {
    return date.toISOString();
  },

  /**
   * Get platform display name
   */
  getPlatformDisplayName(platform: string): string {
    const names: Record<string, string> = {
      twitter: 'Twitter/X',
      linkedin: 'LinkedIn',
      facebook: 'Facebook',
      instagram: 'Instagram',
      youtube: 'YouTube',
      tiktok: 'TikTok',
    };
    return names[platform] || platform.charAt(0).toUpperCase() + platform.slice(1);
  },

  /**
   * Get platform icon
   */
  getPlatformIcon(platform: string): string {
    const icons: Record<string, string> = {
      facebook: '📘',
      twitter: '🐦',
      instagram: '📷',
      linkedin: '💼',
      youtube: '📺',
      tiktok: '🎵',
    };
    return icons[platform] || '📱';
  },

  /**
   * Get platform color classes for Tailwind
   */
  getPlatformColors(platform: string): { border: string; bg: string; text: string } {
    const colors: Record<string, { border: string; bg: string; text: string }> = {
      facebook: {
        border: 'border-blue-500',
        bg: 'bg-blue-50',
        text: 'text-blue-700',
      },
      twitter: {
        border: 'border-sky-500',
        bg: 'bg-sky-50',
        text: 'text-sky-700',
      },
      instagram: {
        border: 'border-pink-500',
        bg: 'bg-pink-50',
        text: 'text-pink-700',
      },
      linkedin: {
        border: 'border-blue-600',
        bg: 'bg-blue-50',
        text: 'text-blue-800',
      },
      youtube: {
        border: 'border-red-500',
        bg: 'bg-red-50',
        text: 'text-red-700',
      },
      tiktok: {
        border: 'border-neutral-800',
        bg: 'bg-neutral-50',
        text: 'text-neutral-800',
      },
    };
    return colors[platform] || {
      border: 'border-neutral-500',
      bg: 'bg-neutral-50',
      text: 'text-neutral-700',
    };
  },
};
