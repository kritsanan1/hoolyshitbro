export interface SocialAccount {
  id: string;
  platform: string;
  username: string;
  isConnected: boolean;
  followers?: number;
}

export interface PostAuthor {
  name: string;
  avatarUrl?: string;
}

export interface PostAnalytics {
  views: number;
  likes: number;
  comments: number;
  shares: number;
}

export interface Post {
  id: string;
  content: string;
  platforms: string[];
  status: 'published' | 'scheduled' | 'draft' | 'failed';
  author: PostAuthor;
  scheduledDate?: string;
  publishedDate?: string;
  createdAt: string;
  analytics?: PostAnalytics;
}

export interface Asset {
  id: string;
  user_id: string;
  name: string;
  type: string;
  size: number;
  file_path: string;
  url: string;
  starred?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  updated_at?: string;
}

export interface ContentPillar {
  id: string;
  user_id: string;
  name: string;
  description?: string | null;
  target_percentage?: number | null;
  current_percentage?: number;
  content_types?: string[] | null;
  kpis?: string[] | null;
  color?: string;
  created_at: string;
  updated_at?: string;
}

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete' | 'incomplete_expired';

export interface Subscription {
  id: string;
  customer_id: string;
  subscription_id?: string | null;
  price_id?: string | null;
  current_period_start: number;
  current_period_end: number;
  cancel_at_period_end: boolean;
  payment_method_brand?: string | null;
  payment_method_last4?: string | null;
  status: SubscriptionStatus; // Changed from subscription_status
  created_at: string;
  updated_at?: string;
  deleted_at?: string | null;
}