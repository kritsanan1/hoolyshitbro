// API Types and Interfaces
export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'editor' | 'viewer';
}

export interface SocialAccount {
  id: string;
  platform: 'facebook' | 'twitter' | 'instagram' | 'linkedin' | 'youtube' | 'tiktok';
  username: string;
  isConnected: boolean;
  followers?: number;
  avatar?: string;
}

export interface Post {
  id: string;
  content: string;
  platforms: string[];
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  scheduledDate?: string;
  publishedDate?: string;
  mediaUrls?: string[];
  analytics?: PostAnalytics;
  author: User;
  createdAt: string;
  updatedAt: string;
}

export interface PostAnalytics {
  views: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  engagement: number;
}

export interface ContentIdea {
  id: string;
  title: string;
  description: string;
  tags: string[];
  priority: 'low' | 'medium' | 'high';
  stage: 'idea' | 'research' | 'outline' | 'draft' | 'ready';
  pillar: string;
  createdAt: string;
  author: User;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  status: 'planning' | 'active' | 'review' | 'completed';
  progress: number;
  deadline: string;
  members: User[];
  createdAt: string;
}

export interface AnalyticsData {
  totalViews: number;
  totalEngagement: number;
  totalFollowers: number;
  engagementRate: number;
  topPosts: Post[];
  platformMetrics: Record<string, PostAnalytics>;
  timeSeriesData: Array<{
    date: string;
    views: number;
    engagement: number;
  }>;
}

export interface Asset {
  id: string;
  name: string;
  type: 'image' | 'video' | 'document' | 'template';
  url: string;
  size: number;
  createdAt: string;
  tags: string[];
  folder?: string;
}